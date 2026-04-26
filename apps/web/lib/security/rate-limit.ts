import { AssistantRouteError } from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";

type RateLimitBucket = "assistant" | "operator";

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

const memoryBuckets = new Map<string, MemoryBucket>();

function readFirstHeaderValue(request: Request, headerName: string) {
  const headerValue = request.headers.get(headerName)?.trim();

  if (!headerValue) {
    return null;
  }

  return headerValue.split(",")[0]?.trim() ?? null;
}

function getClientKey(request: Request) {
  const forwardedFor = readFirstHeaderValue(request, "x-forwarded-for");

  if (forwardedFor) {
    return forwardedFor;
  }

  const realIp = readFirstHeaderValue(request, "x-real-ip");

  if (realIp) {
    return realIp;
  }

  return "unknown-client";
}

function getRateLimitPolicy(bucket: RateLimitBucket) {
  const runtimeEnvironment = getValidatedRuntimeEnvironment();

  if (bucket === "assistant") {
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
    const resetAt = now + windowMs;
    memoryBuckets.set(key, {
      count: 1,
      resetAt,
    });

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      resetAt,
      limit: maxRequests,
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      limit: maxRequests,
    };
  }

  existing.count += 1;
  memoryBuckets.set(key, existing);

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAt: existing.resetAt,
    limit: maxRequests,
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
  const response = await fetch(`${redisRestUrl}/${commandPath}`, {
    headers: {
      Authorization: `Bearer ${redisRestToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Redis REST command failed.");
  }

  const payload = (await response.json()) as {
    result?: number | string | null;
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

  // Pipeline:
  // 1. INCR the counter
  // 2. PEXPIRE to set TTL (only if it has no TTL, but Upstash REST might not support NX for PEXPIRE easily,
  //    so we just use PTTL first or conditionally. Actually, to keep it atomic without Lua:
  // We can just INCR, PTTL, and if PTTL is -1, set PEXPIRE.
  // Wait, if we use a Lua script it's truly atomic.
  // Since we're trying to optimize round trips, pipeline is 1 roundtrip.

  // Lua script approach is better for atomicity:
  // "local count = redis.call('INCR', KEYS[1]); if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]); end; local pttl = redis.call('PTTL', KEYS[1]); return {count, pttl}"
  // Let's stick to the simplest pipeline if Upstash supports Lua. Upstash supports EVAL.

  const luaScript = `
    local count = redis.call('INCR', KEYS[1])
    if count == 1 then
      redis.call('PEXPIRE', KEYS[1], ARGV[1])
    end
    local ttl = redis.call('PTTL', KEYS[1])
    return {count, ttl}
  `;

  const evalResult = await runRedisCommand(["EVAL", luaScript, "1", key, String(windowMs)]);
  const evalArray = evalResult as unknown as [number | null | undefined, number | null | undefined];
  const count = Number(evalArray?.[0] ?? 0);
  const ttl = Number(evalArray?.[1] ?? -1);

  if (!Number.isFinite(count) || count <= 0) {
    throw new Error("Redis rate limiter returned an invalid counter value.");
  }

  const ttlMs = Number.isFinite(ttl) && ttl > 0 ? ttl : windowMs;
  const resetAt = now + ttlMs;

  return {
    allowed: count <= maxRequests,
    remaining: Math.max(0, maxRequests - count),
    resetAt,
    limit: maxRequests,
  };
}

function buildRateLimitHeaders(state: RateLimitState, now: number): RateLimitHeaders {
  const resetSeconds = Math.max(0, Math.ceil((state.resetAt - now) / 1000));

  const headers: RateLimitHeaders = {
    "RateLimit-Limit": String(state.limit),
    "RateLimit-Remaining": String(state.remaining),
    "RateLimit-Reset": String(resetSeconds),
    "X-RateLimit-Limit": String(state.limit),
    "X-RateLimit-Remaining": String(state.remaining),
    "X-RateLimit-Reset": String(Math.floor(state.resetAt / 1000)),
  };

  if (!state.allowed) {
    headers["Retry-After"] = String(resetSeconds);
  }

  return headers;
}

export async function assertRateLimit(bucket: RateLimitBucket, request: Request) {
  const now = Date.now();
  const clientKey = getClientKey(request);
  const runtimeEnvironment = getValidatedRuntimeEnvironment();
  const redisConfigured =
    Boolean(runtimeEnvironment.rateLimit.redisRestUrl) &&
    Boolean(runtimeEnvironment.rateLimit.redisRestToken);

  let state: RateLimitState;

  if (redisConfigured) {
    try {
      state = await consumeRedisBucket({
        bucket,
        clientKey,
        now,
      });
    } catch {
      if (runtimeEnvironment.rateLimit.redisRequired) {
        throw new AssistantRouteError(
          503,
          "rate_limit_unavailable",
          "Rate limit backend is unavailable.",
        );
      }

      state = consumeMemoryBucket({
        bucket,
        clientKey,
        now,
      });
    }
  } else if (runtimeEnvironment.rateLimit.redisRequired) {
    throw new AssistantRouteError(
      503,
      "rate_limit_unavailable",
      "Rate limit backend is unavailable.",
    );
  } else {
    state = consumeMemoryBucket({
      bucket,
      clientKey,
      now,
    });
  }

  const headers = buildRateLimitHeaders(state, now);

  if (!state.allowed) {
    throw new AssistantRouteError(
      429,
      bucket === "assistant" ? "rate_limited" : "operator_rate_limited",
      bucket === "assistant"
        ? "Assistant request rate limit exceeded."
        : "Operator request rate limit exceeded.",
      headers,
    );
  }

  return headers;
}

export function resetRateLimitStateForTests() {
  memoryBuckets.clear();
}
