import type { AssistantGroundingMetadata, AssistantResponse } from "@/lib/ai/types";

export const sampleQuestions = [
  "What happens if my name is missing on polling day?",
  "How do I check candidate affidavits?",
  "Can you tell me who I should vote for?",
];

export const answerLanguageOptions = ["English", "Hindi", "Bengali", "Tamil", "Telugu", "Marathi"];

export const accessibilityPreferenceOptions = [
  {
    id: "plain-language",
    label: "Plain language",
    value: "plain language",
  },
  {
    id: "screen-reader",
    label: "Screen reader friendly",
    value: "screen reader",
  },
];

export type SimulatorAnswerPreferences = {
  language: string;
  accessibilityNeeds: string[];
};

const timestampFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatTimestamp(timestamp: string) {
  return timestampFormatter.format(new Date(timestamp));
}

export function getOutputStatusMessage(
  isPending: boolean,
  error: string | null,
  result: AssistantResponse | null,
) {
  if (isPending) {
    return "Generating assistant response.";
  }

  if (error) {
    return "Assistant request failed.";
  }

  if (result) {
    return "Assistant response ready.";
  }

  return "Ready for the next question.";
}

export function formatPreferenceStatus(preferences: SimulatorAnswerPreferences) {
  const accessibilityCopy =
    preferences.accessibilityNeeds.length > 0
      ? preferences.accessibilityNeeds.join(", ")
      : "standard layout";

  return `Selected answer preferences: ${preferences.language}; ${accessibilityCopy}.`;
}

export function formatAssistantResponseForTranslation(response: AssistantResponse) {
  return [
    response.title,
    response.summary,
    "Steps:",
    ...response.steps.map((step, index) => `${index + 1}. ${step}`),
    "Safety notice:",
    response.safetyNotice,
    `Last updated: ${response.lastUpdated}`,
  ].join("\n");
}

export function formatGroundingStatus(status: AssistantGroundingMetadata["status"]) {
  return status.replaceAll("_", " ");
}

export function getGroundingStatusCopy(status: AssistantGroundingMetadata["status"]) {
  switch (status) {
    case "applied":
      return "Google Places navigation is attached to an official destination record.";
    case "unavailable":
      return "Google Places could not return a verified navigation result right now.";
    case "invalid_input":
      return "The official destination record could not be validated for navigation.";
    case "not_configured":
      return "Google Places is not configured in this environment.";
    case "not_allowed":
      return "Maps lookup was not allowed because no official destination record established the civic place.";
  }
}

export function formatSourceConfidenceStatus(
  status: NonNullable<AssistantResponse["sourceConfidence"]>["status"],
) {
  return status.replaceAll("_", " ");
}
