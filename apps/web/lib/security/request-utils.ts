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
