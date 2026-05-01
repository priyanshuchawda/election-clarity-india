import { languageLabels } from "./lexicon";

export function normalizeSearchText(text: string) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeSearchText(text: string) {
  return normalizeSearchText(text).split(" ").filter(Boolean);
}

export function normalizePreferredLanguage(language: string | undefined) {
  if (!language) {
    return null;
  }

  const normalized = language.trim().toLowerCase();
  return languageLabels[normalized] ?? language.trim();
}

export function describeAccessibilityNeeds(accessibilityNeeds: string[] | undefined) {
  const needs = accessibilityNeeds?.map((need) => need.trim()).filter(Boolean);

  if (!needs?.length) {
    return null;
  }

  return needs.join(", ");
}
