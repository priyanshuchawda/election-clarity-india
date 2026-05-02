export function normalizeOptionalValue(value: string | undefined) {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.length === 0) {
    return null;
  }

  if (trimmed === "undefined" || trimmed === "null") {
    return null;
  }

  return trimmed;
}

export function parsePositiveIntegerEnvValue(
  value: string | undefined,
  fallbackValue: number,
  envName: string,
) {
  const normalizedValue = normalizeOptionalValue(value);

  if (!normalizedValue) {
    return fallbackValue;
  }

  const parsedValue = Number.parseInt(normalizedValue, 10);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    throw new Error(`${envName} must be a positive integer when provided.`);
  }

  return parsedValue;
}

export function parseBooleanEnvValue(
  value: string | undefined,
  fallbackValue: boolean,
  envName: string,
) {
  const normalizedValue = normalizeOptionalValue(value);

  if (!normalizedValue) {
    return fallbackValue;
  }

  if (normalizedValue.toLowerCase() === "true") {
    return true;
  }

  if (normalizedValue.toLowerCase() === "false") {
    return false;
  }

  throw new Error(`${envName} must be \"true\" or \"false\" when provided.`);
}

export function parseCsvEnvValue(value: string | undefined) {
  return (normalizeOptionalValue(value) ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}
