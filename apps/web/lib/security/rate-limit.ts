import { AssistantRouteError } from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import { getClientIdentity, type ClientIdentity } from "@/lib/security/client-identity";
import { fetchWithTimeout } from "@/lib/security/request-utils";

type RateLimitBucket = "assistant" | "operator" | "public_api";

type MemoryBucket = {
  count: number;
  resetAt: number;
};

type RateLimitState = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
};

type RateLimitHeaders = Record<string, string>;

type RedisRateLimitEvalResult = {
  count: number;
  ttlMs: number;
};

export interface RateLimitHealthEvent {
  type: "rate_limit_health";
  bucket: RateLimitBucket;
  backend: "redis";
  status: "unavailable";
  redisRequired: boolean;
  clientIdentitySource: ClientIdentity["source"];
  errorName: string;
}

const memoryBuckets = new Map<string, MemoryBucket>();
const RATE_LIMIT_UNAVAILABLE_MESSAGE = "Rate limit backend is unavailable.";
const REDIS_RATE_LIMIT_LUA_SCRIPT = `
  local count = redis.call('INCR', KEYS[1])
  if count == 1 then
    redis.call('PEXPIRE', KEYS[1], ARGV[1])
  end
  local ttl = redis.call('PTTL', KEYS[1])
  return {count, ttl}
`;
const MS_PER_SECOND = 1000;
const REDIS_FETCH_TIMEOUT_MS = 3_000;
const REDIS_EVAL_RESULT_COUNTER_INDEX = 0;
const REDIS_EVAL_RESULT_TTL_INDEX = 1;

function getRateLimitPolicy(bucket: RateLimitBucket) {
  const runtimeEnvironment = getValidatedRuntimeEnvironment();

  if (bucket === "assistant" || bucket === "public_api") {
    return {
      maxRequests: runtimeEnvironment.assistantRequestPolicy.rateLimitMaxRequests,
      windowMs: runtimeEnvironment.assistantRequestPolicy.rateLimitWindowMs,
    };
  }

  return {
    maxRequests: runtimeEnvironment.operatorRequestPolicy.rateLimitMaxRequests,
    windowMs: runtimeEnvironment.operatorRequestPolicy.rateLimitWindowMs,
  };
}

function getBucketKey(bucket: RateLimitBucket, clientKey: string) {
  return `rl:${bucket}:${clientKey}`;
}

function cleanupExpiredMemoryBuckets(now: number) {
  for (const [key, value] of memoryBuckets.entries()) {
    if (value.resetAt <= now) {
      memoryBuckets.delete(key);
    }
  }
}

function createRateLimitState({
  allowed,
  count,
  limit,
  resetAt,
}: {
  allowed: boolean;
  count: number;
  limit: number;
  resetAt: number;
}): RateLimitState {
  return {
    allowed,
    remaining: Math.max(0, limit - count),
    resetAt,
    limit,
  };
}

function initializeMemoryBucket(key: string, now: number, maxRequests: number, windowMs: number) {
  const resetAt = now + windowMs;
  memoryBuckets.set(key, {
    count: 1,
    resetAt,
  });

  return createRateLimitState({
    allowed: true,
    count: 1,
    limit: maxRequests,
    resetAt,
  });
}

function consumeExistingMemoryBucket(existing: MemoryBucket, maxRequests: number) {
  if (existing.count >= maxRequests) {
    return createRateLimitState({
      allowed: false,
      count: maxRequests,
      limit: maxRequests,
      resetAt: existing.resetAt,
    });
  }

  existing.count += 1;

  return createRateLimitState({
    allowed: true,
    count: existing.count,
    limit: maxRequests,
    resetAt: existing.resetAt,
  });
}

function consumeMemoryBucket({
  bucket,
  clientKey,
  now,
}: {
  bucket: RateLimitBucket;
  clientKey: string;
  now: number;
}): RateLimitState {
  cleanupExpiredMemoryBuckets(now);

  const { maxRequests, windowMs } = getRateLimitPolicy(bucket);
  const key = getBucketKey(bucket, clientKey);
  const existing = memoryBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    return initializeMemoryBucket(key, now, maxRequests, windowMs);
  }

  const state = consumeExistingMemoryBucket(existing, maxRequests);
  memoryBuckets.set(key, existing);
  return state;
}

function parseRedisNumericValue(value: unknown, fieldName: string) {
  const parsedValue = typeof value === "number" || typeof value === "string" ? Number(value) : NaN;

  if (!Number.isFinite(parsedValue)) {
    throw new Error(`Redis rate limiter returned an invalid ${fieldName} value.`);
  }

  return parsedValue;
}

function parseRedisRateLimitEvalResult(
  evalResult: unknown,
  windowMs: number,
): RedisRateLimitEvalResult {
  if (!Array.isArray(evalResult) || evalResult.length < 2) {
    throw new Error("Redis rate limiter returned an invalid EVAL payload.");
  }

  const count = parseRedisNumericValue(evalResult[REDIS_EVAL_RESULT_COUNTER_INDEX], "counter");
  const ttl = parseRedisNumericValue(evalResult[REDIS_EVAL_RESULT_TTL_INDEX], "ttl");

  if (count <= 0) {
    throw new Error("Redis rate limiter returned an invalid counter value.");
  }

  return {
    count,
    ttlMs: ttl > 0 ? ttl : windowMs,
  };
}

async function runRedisCommand(command: string[]) {
  const {
    rateLimit: { redisRestToken, redisRestUrl },
  } = getValidatedRuntimeEnvironment();

  if (!redisRestUrl || !redisRestToken) {
    throw new Error("Redis REST configuration is missing.");
  }

  const encodedCommand = command.map((part) => encodeURIComponent(part));
  const commandPath = encodedCommand.join("/");
  const response = await fetchWithTimeout(
    fetch,
    `${redisRestUrl}/${commandPath}`,
    {
      headers: {
        Authorization: `Bearer ${redisRestToken}`,
      },
    },
    REDIS_FETCH_TIMEOUT_MS,
  );

  if (!response.ok) {
    throw new Error("Redis REST command failed.");
  }

  const payload = (await response.json()) as {
    result?: unknown;
  };

  return payload.result;
}

async function consumeRedisBucket({
  bucket,
  clientKey,
  now,
}: {
  bucket: RateLimitBucket;
  clientKey: string;
  now: number;
}): Promise<RateLimitState> {
  const { maxRequests, windowMs } = getRateLimitPolicy(bucket);
  const key = getBucketKey(bucket, clientKey);

  const evalResult = await runRedisCommand([
    "EVAL",
    REDIS_RATE_LIMIT_LUA_SCRIPT,
    "1",
    key,
    String(windowMs),
  ]);
  const { count, ttlMs } = parseRedisRateLimitEvalResult(evalResult, windowMs);
  const resetAt = now + ttlMs;

  return createRateLimitState({
    allowed: count <= maxRequests,
    count,
    limit: maxRequests,
    resetAt,
  });
}

function buildRateLimitHeaders(state: RateLimitState, now: number): RateLimitHeaders {
  const resetSeconds = Math.max(0, Math.ceil((state.resetAt - now) / MS_PER_SECOND));

  const headers: RateLimitHeaders = {
    "RateLimit-Limit": String(state.limit),
    "RateLimit-Remaining": String(state.remaining),
    "RateLimit-Reset": String(resetSeconds),
    "X-RateLimit-Limit": String(state.limit),
    "X-RateLimit-Remaining": String(state.remaining),
    "X-RateLimit-Reset": String(Math.floor(state.resetAt / MS_PER_SECOND)),
  };

  if (!state.allowed) {
    headers["Retry-After"] = String(resetSeconds);
  }

  return headers;
}

function throwRateLimitUnavailable() {
  throw new AssistantRouteError(503, "rate_limit_unavailable", RATE_LIMIT_UNAVAILABLE_MESSAGE);
}

function logRateLimitHealth(event: RateLimitHealthEvent) {
  console.warn(JSON.stringify(event));
}

async function consumeRateLimitState({
  bucket,
  clientKey,
  clientIdentitySource,
  now,
}: {
  bucket: RateLimitBucket;
  clientKey: string;
  clientIdentitySource: ClientIdentity["source"];
  now: number;
}): Promise<RateLimitState> {
  const runtimeEnvironment = getValidatedRuntimeEnvironment();
  const redisConfigured =
    Boolean(runtimeEnvironment.rateLimit.redisRestUrl) &&
    Boolean(runtimeEnvironment.rateLimit.redisRestToken);
  if (redisConfigured) {
    try {
      return await consumeRedisBucket({
        bucket,
        clientKey,
        now,
      });
    } catch (error) {
      logRateLimitHealth({
        type: "rate_limit_health",
        bucket,
        backend: "redis",
        status: "unavailable",
        redisRequired: runtimeEnvironment.rateLimit.redisRequired,
        clientIdentitySource,
        errorName: error instanceof Error ? error.name : "UnknownError",
      });

      if (runtimeEnvironment.rateLimit.redisRequired) {
        throwRateLimitUnavailable();
      }

      return consumeMemoryBucket({
        bucket,
        clientKey,
        now,
      });
    }
  }

  if (runtimeEnvironment.rateLimit.redisRequired) {
    throwRateLimitUnavailable();
  }

  return consumeMemoryBucket({
    bucket,
    clientKey,
    now,
  });
}

function throwRateLimitedError(bucket: RateLimitBucket, headers: RateLimitHeaders) {
  const isOperatorBucket = bucket === "operator";
  throw new AssistantRouteError(
    429,
    isOperatorBucket ? "operator_rate_limited" : "rate_limited",
    isOperatorBucket ? "Operator request rate limit exceeded." : "API request rate limit exceeded.",
    headers,
  );
}

export async function assertRateLimit(bucket: RateLimitBucket, request: Request) {
  const now = Date.now();
  const clientIdentity = getClientIdentity(request);
  const state = await consumeRateLimitState({
    bucket,
    clientKey: clientIdentity.key,
    clientIdentitySource: clientIdentity.source,
    now,
  });
  const headers = buildRateLimitHeaders(state, now);

  if (!state.allowed) {
    throwRateLimitedError(bucket, headers);
  }

  return headers;
}

export function resetRateLimitStateForTests() {
  memoryBuckets.clear();
}
