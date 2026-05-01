export interface ProviderErrorLogContext {
  provider: string;
  operation: string;
}

export interface SafeProviderError extends ProviderErrorLogContext {
  name?: string;
  message: string;
  statusCode?: number;
  requestId?: string;
  stack?: string;
  details?: unknown;
}

const MAX_STRING_LENGTH = 500;
const MAX_DEPTH = 4;
const SENSITIVE_FIELD_PATTERN =
  /^(api[-_]?key|apikey|authorization|access[-_]?token|accesstoken|refresh[-_]?token|refreshtoken|token|secret|password|credential)s?$/i;
const URL_SECRET_PARAM_PATTERN =
  /((?:[?&]|\b)(?:key|api_key|apiKey|access_token|refresh_token|token|auth|authorization)=)([^&#\s]+)/gi;
const HEADER_SECRET_PATTERN = /(authorization\s*[:=]\s*)(bearer\s+)?[^\s,;}\]]+/gi;
const BEARER_TOKEN_PATTERN = /\bbearer\s+[a-z0-9._~+/=-]{12,}/gi;
const GOOGLE_API_KEY_PATTERN = /\bAIza[0-9A-Za-z_-]{20,}\b/g;

function truncateString(value: string) {
  if (value.length <= MAX_STRING_LENGTH) {
    return value;
  }

  return `${value.slice(0, 240)}...[truncated ${value.length - 240} chars]`;
}

export function redactSensitiveString(value: string) {
  return truncateString(value)
    .replace(HEADER_SECRET_PATTERN, "$1$2[REDACTED]")
    .replace(BEARER_TOKEN_PATTERN, "Bearer [REDACTED]")
    .replace(URL_SECRET_PARAM_PATTERN, "$1[REDACTED]")
    .replace(GOOGLE_API_KEY_PATTERN, "[REDACTED_GOOGLE_API_KEY]");
}

function isSensitiveFieldName(fieldName: string) {
  return SENSITIVE_FIELD_PATTERN.test(fieldName);
}

function redactObjectValue(value: unknown, depth: number): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return redactSensitiveString(value);
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (depth >= MAX_DEPTH) {
    return "[REDACTED_DEEP_OBJECT]";
  }

  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactObjectValue(item, depth + 1));
  }

  if (typeof value === "object") {
    const output: Record<string, unknown> = {};

    for (const [key, nestedValue] of Object.entries(value as Record<string, unknown>)) {
      output[key] = isSensitiveFieldName(key)
        ? "[REDACTED]"
        : redactObjectValue(nestedValue, depth + 1);
    }

    return output;
  }

  return String(value);
}

function readNumberField(error: unknown, fieldNames: string[]) {
  if (!error || typeof error !== "object") {
    return undefined;
  }

  for (const fieldName of fieldNames) {
    const value = Reflect.get(error, fieldName);
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }

  const response = Reflect.get(error, "response");
  if (response && typeof response === "object") {
    const status = Reflect.get(response, "status");
    if (typeof status === "number" && Number.isFinite(status)) {
      return status;
    }
  }

  return undefined;
}

function readStringField(error: unknown, fieldNames: string[]) {
  if (!error || typeof error !== "object") {
    return undefined;
  }

  for (const fieldName of fieldNames) {
    const value = Reflect.get(error, fieldName);
    if (typeof value === "string" && value.trim().length > 0) {
      return redactSensitiveString(value.trim());
    }
  }

  return undefined;
}

function getErrorName(error: unknown) {
  return error instanceof Error
    ? error.name
    : (readStringField(error, ["name", "errorName"]) ?? undefined);
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return redactSensitiveString(error.message);
  }

  if (typeof error === "string") {
    return redactSensitiveString(error);
  }

  const message = readStringField(error, ["message", "statusText", "error"]);
  return message ?? "Provider operation failed.";
}

function shouldIncludeStack(includeStack?: boolean) {
  if (includeStack !== undefined) {
    return includeStack;
  }

  const runtime = globalThis as typeof globalThis & {
    process?: {
      env?: {
        NODE_ENV?: string;
      };
    };
  };

  return runtime.process?.env?.NODE_ENV !== "production";
}

export function redactProviderError(
  error: unknown,
  context: ProviderErrorLogContext,
  options?: {
    includeStack?: boolean;
  },
): SafeProviderError {
  const safeError: SafeProviderError = {
    provider: context.provider,
    operation: context.operation,
    name: getErrorName(error),
    message: getErrorMessage(error),
    statusCode: readNumberField(error, ["status", "statusCode", "code"]),
    requestId: readStringField(error, ["requestId", "x-request-id", "x-goog-request-id"]),
  };

  if (error instanceof Error && shouldIncludeStack(options?.includeStack) && error.stack) {
    safeError.stack = redactSensitiveString(error.stack);
  }

  if (error && typeof error === "object" && !(error instanceof Error)) {
    safeError.details = redactObjectValue(error, 0);
  }

  return safeError;
}

export function formatProviderErrorForLog(
  error: unknown,
  context: ProviderErrorLogContext,
  options?: {
    includeStack?: boolean;
  },
) {
  return redactProviderError(error, context, options);
}
