export function isNonEmptyToolString(value: unknown, maxLength = 1_000): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

export function isOptionalToolString(value: unknown, maxLength = 120): value is string | undefined {
  return value === undefined || (typeof value === "string" && value.length <= maxLength);
}

export function isFiniteToolNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function isOptionalToolBoolean(value: unknown): value is boolean | undefined {
  return value === undefined || typeof value === "boolean";
}

export function isAllowedToolValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && allowed.includes(value as T);
}

export const pollingSearchTypes = [
  "official_booth_lookup",
  "official_election_office",
  "voter_service_portal",
  "election_office",
  "voter_registration_centre",
] as const;

export const timelineElectionTypes = [
  "lok_sabha",
  "rajya_sabha",
  "state_assembly",
  "panchayat",
  "municipal",
  "general",
] as const;
