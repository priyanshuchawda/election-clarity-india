export interface FunctionCallResult {
  /** The tool name that was executed. */
  toolName: string;
  /** Whether execution was successful. */
  success: boolean;
  /** The result data from tool execution. */
  data: unknown;
  /** Error message if execution failed. */
  error?: string;
}

const REDACTED = "[redacted]";
const MAX_TOOL_STRING_LENGTH = 1_000;

export function sanitizeToolData(value: unknown, depth = 0): unknown {
  if (depth > 6) {
    return "[truncated]";
  }

  if (typeof value === "string") {
    return value.length > MAX_TOOL_STRING_LENGTH
      ? `${value.slice(0, MAX_TOOL_STRING_LENGTH)}...`
      : value;
  }

  if (typeof value !== "object" || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeToolData(item, depth + 1));
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, entryValue]) => [
      key,
      /api.?key|secret|token|authorization|cookie|credential/i.test(key)
        ? REDACTED
        : sanitizeToolData(entryValue, depth + 1),
    ]),
  );
}

export function publicToolFailure(toolName: string, error: string): FunctionCallResult {
  return {
    toolName,
    success: false,
    data: null,
    error,
  };
}

export function publicExecutionFailure(toolName: string): FunctionCallResult {
  return publicToolFailure(toolName, `${toolName} is temporarily unavailable.`);
}

export function publicInvalidArguments(toolName: string): FunctionCallResult {
  return publicToolFailure(toolName, "Invalid assistant tool arguments.");
}
