/**
 * Extracts the first header value from a (potentially comma-separated) header.
 * Returns null if the header is missing or empty.
 */
export function readFirstHeaderValue(request: Request, headerName: string) {
  const headerValue = request.headers.get(headerName)?.trim();

  if (!headerValue) {
    return null;
  }

  return headerValue.split(",")[0]?.trim() ?? null;
}

export class ProviderTimeoutError extends Error {
  constructor(readonly timeoutMs: number) {
    super(`Provider request timed out after ${timeoutMs}ms.`);
    this.name = "ProviderTimeoutError";
  }
}

export async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  input: Parameters<typeof fetch>[0],
  init: RequestInit = {},
  timeoutMs = 8_000,
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetchImpl(input, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new ProviderTimeoutError(timeoutMs);
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
