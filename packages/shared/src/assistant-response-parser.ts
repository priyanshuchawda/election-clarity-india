import type {
  AssistantGroundedPlace,
  AssistantGroundingMetadata,
  AssistantGroundingOfficialSource,
  AssistantGroundingStatus,
  AssistantMode,
  AssistantModelResponse,
  AssistantResponse,
  AssistantRuntimeFailureReason,
  AssistantRuntimeSource,
  AssistantSourceConfidence,
  AssistantSourceConfidenceStatus,
} from "./assistant-types";
import {
  assistantGroundingProvider,
  assistantGroundingStatuses,
  assistantModes,
  assistantRuntimeFailureReasons,
  assistantRuntimeGroundingSources,
  assistantRuntimeSources,
  assistantSourceConfidenceStatuses,
} from "./assistant-types";

const modeSet = new Set<AssistantMode>(assistantModes);
const groundingStatusSet = new Set<AssistantGroundingStatus>(assistantGroundingStatuses);
const runtimeSourceSet = new Set<AssistantRuntimeSource>(assistantRuntimeSources);
const runtimeFailureReasonSet = new Set<AssistantRuntimeFailureReason>(
  assistantRuntimeFailureReasons,
);
const runtimeGroundingSourceSet = new Set<string>(assistantRuntimeGroundingSources);
const sourceConfidenceStatusSet = new Set<AssistantSourceConfidenceStatus>(
  assistantSourceConfidenceStatuses,
);

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isAssistantResponseRuntimeUsage(value: unknown): value is {
  inputTokens: number;
  outputTokens: number;
  totalCostUSD: number;
} {
  return (
    !!value &&
    typeof value === "object" &&
    typeof Reflect.get(value, "inputTokens") === "number" &&
    typeof Reflect.get(value, "outputTokens") === "number" &&
    typeof Reflect.get(value, "totalCostUSD") === "number"
  );
}

function asObjectRecord(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  return value as Record<string, unknown>;
}

function parseAssistantGroundedPlace(place: unknown): AssistantGroundedPlace | undefined {
  const placeObject = asObjectRecord(place);
  if (!placeObject) {
    return undefined;
  }

  return {
    placeId: Reflect.get(placeObject, "placeId") as string | undefined,
    displayName: Reflect.get(placeObject, "displayName") as string,
    formattedAddress: Reflect.get(placeObject, "formattedAddress") as string,
    googleMapsUri: Reflect.get(placeObject, "googleMapsUri") as string,
  };
}

function parseAssistantGroundingOfficialSource(
  officialSource: unknown,
): AssistantGroundingOfficialSource | undefined {
  const officialSourceObject = asObjectRecord(officialSource);
  if (!officialSourceObject) {
    return undefined;
  }

  return {
    recordId: Reflect.get(officialSourceObject, "recordId") as string,
    label: Reflect.get(officialSourceObject, "label") as string,
    url: Reflect.get(officialSourceObject, "url") as string,
    destinationLabel: Reflect.get(officialSourceObject, "destinationLabel") as string,
    destinationAddress: Reflect.get(officialSourceObject, "destinationAddress") as string,
  };
}

function validateGroundingPlace(place: unknown) {
  if (place === undefined) {
    return;
  }

  if (
    !place ||
    typeof place !== "object" ||
    (Reflect.get(place, "placeId") !== undefined &&
      typeof Reflect.get(place, "placeId") !== "string") ||
    typeof Reflect.get(place, "displayName") !== "string" ||
    typeof Reflect.get(place, "formattedAddress") !== "string" ||
    typeof Reflect.get(place, "googleMapsUri") !== "string"
  ) {
    throw new Error("Assistant response grounding metadata is invalid.");
  }
}

function validateGroundingOfficialSource(officialSource: unknown) {
  if (officialSource === undefined) {
    return;
  }

  if (
    !officialSource ||
    typeof officialSource !== "object" ||
    typeof Reflect.get(officialSource, "recordId") !== "string" ||
    typeof Reflect.get(officialSource, "label") !== "string" ||
    typeof Reflect.get(officialSource, "url") !== "string" ||
    typeof Reflect.get(officialSource, "destinationLabel") !== "string" ||
    typeof Reflect.get(officialSource, "destinationAddress") !== "string"
  ) {
    throw new Error("Assistant response grounding metadata is invalid.");
  }
}

function validateAssistantResponseMode(mode: unknown) {
  if (typeof mode !== "string" || !modeSet.has(mode as AssistantMode)) {
    throw new Error("Assistant response mode is invalid.");
  }
}

function validateAssistantResponseText(title: unknown, summary: unknown) {
  if (typeof title !== "string" || typeof summary !== "string") {
    throw new Error("Assistant response text fields are invalid.");
  }
}

function validateAssistantResponseSteps(steps: unknown) {
  if (!Array.isArray(steps) || steps.some((step) => typeof step !== "string")) {
    throw new Error("Assistant response steps are invalid.");
  }
}

function validateAssistantResponseCitations(citations: unknown) {
  if (
    !Array.isArray(citations) ||
    citations.some((citation) => {
      if (!citation || typeof citation !== "object") return true;
      return (
        typeof Reflect.get(citation, "label") !== "string" ||
        typeof Reflect.get(citation, "url") !== "string"
      );
    })
  ) {
    throw new Error("Assistant response citations are invalid.");
  }
}

function validateAssistantResponseMetadata(
  lastUpdated: unknown,
  safetyNotice: unknown,
  usedLiveModel: unknown,
) {
  if (
    typeof lastUpdated !== "string" ||
    typeof safetyNotice !== "string" ||
    typeof usedLiveModel !== "boolean"
  ) {
    throw new Error("Assistant response metadata is invalid.");
  }
}

function assertRuntimeMetadataError(): never {
  throw new Error("Assistant response runtime metadata is invalid.");
}

function validateAssistantResponseRuntime(runtime: unknown) {
  const runtimeObject = asObjectRecord(runtime);
  if (!runtimeObject) {
    assertRuntimeMetadataError();
  }

  const source = Reflect.get(runtimeObject, "source");
  const attemptedModels = Reflect.get(runtimeObject, "attemptedModels");
  const model = Reflect.get(runtimeObject, "model");
  const failureReason = Reflect.get(runtimeObject, "failureReason");
  const usageRaw = Reflect.get(runtimeObject, "usage");
  const groundingSources = Reflect.get(runtimeObject, "groundingSources");

  if (
    typeof source !== "string" ||
    !runtimeSourceSet.has(source as AssistantRuntimeSource) ||
    !isStringArray(attemptedModels)
  ) {
    assertRuntimeMetadataError();
  }
  if (model !== undefined && typeof model !== "string") {
    assertRuntimeMetadataError();
  }
  if (
    failureReason !== undefined &&
    (typeof failureReason !== "string" ||
      !runtimeFailureReasonSet.has(failureReason as AssistantRuntimeFailureReason))
  ) {
    assertRuntimeMetadataError();
  }
  if (usageRaw !== undefined && !isAssistantResponseRuntimeUsage(usageRaw)) {
    assertRuntimeMetadataError();
  }
  if (
    groundingSources !== undefined &&
    (!Array.isArray(groundingSources) ||
      groundingSources.some((source) => !runtimeGroundingSourceSet.has(source as string)))
  ) {
    assertRuntimeMetadataError();
  }
}

function validateAssistantResponseGrounding(grounding: unknown) {
  if (grounding === undefined) {
    return;
  }

  if (!grounding || typeof grounding !== "object") {
    throw new Error("Assistant response grounding metadata is invalid.");
  }

  const provider = Reflect.get(grounding, "provider");
  const required = Reflect.get(grounding, "required");
  const status = Reflect.get(grounding, "status");
  const place = Reflect.get(grounding, "place");
  const officialSource = Reflect.get(grounding, "officialSource");

  if (
    provider !== assistantGroundingProvider ||
    typeof required !== "boolean" ||
    typeof status !== "string"
  ) {
    throw new Error("Assistant response grounding metadata is invalid.");
  }

  if (!groundingStatusSet.has(status as AssistantGroundingStatus)) {
    throw new Error("Assistant response grounding metadata is invalid.");
  }

  validateGroundingPlace(place);
  validateGroundingOfficialSource(officialSource);
}

function parseAssistantGroundingMetadata(
  grounding: unknown,
): AssistantGroundingMetadata | undefined {
  const groundingObject = asObjectRecord(grounding);
  if (!groundingObject) {
    return undefined;
  }

  return {
    provider: assistantGroundingProvider,
    required: Reflect.get(groundingObject, "required") as boolean,
    status: Reflect.get(groundingObject, "status") as AssistantGroundingStatus,
    officialSource: parseAssistantGroundingOfficialSource(
      Reflect.get(groundingObject, "officialSource"),
    ),
    place: parseAssistantGroundedPlace(Reflect.get(groundingObject, "place")),
  };
}

function parseAssistantCitations(citations: unknown) {
  return (citations as unknown[]).map((citation) => ({
    label: Reflect.get(citation as object, "label") as string,
    url: Reflect.get(citation as object, "url") as string,
  }));
}

function validateAssistantSourceConfidence(sourceConfidence: unknown) {
  if (sourceConfidence === undefined) {
    return;
  }

  if (!sourceConfidence || typeof sourceConfidence !== "object") {
    throw new Error("Assistant response source confidence metadata is invalid.");
  }

  const status = Reflect.get(sourceConfidence, "status");
  const checkedAt = Reflect.get(sourceConfidence, "checkedAt");
  const citationUrls = Reflect.get(sourceConfidence, "citationUrls");

  if (
    typeof status !== "string" ||
    !sourceConfidenceStatusSet.has(status as AssistantSourceConfidenceStatus) ||
    typeof Reflect.get(sourceConfidence, "label") !== "string" ||
    typeof Reflect.get(sourceConfidence, "detail") !== "string" ||
    (checkedAt !== undefined && typeof checkedAt !== "string") ||
    !Array.isArray(citationUrls) ||
    citationUrls.some((url) => typeof url !== "string")
  ) {
    throw new Error("Assistant response source confidence metadata is invalid.");
  }
}

function parseAssistantSourceConfidence(
  sourceConfidence: unknown,
): AssistantSourceConfidence | undefined {
  const sourceConfidenceObject = asObjectRecord(sourceConfidence);
  if (!sourceConfidenceObject) {
    return undefined;
  }

  return {
    status: Reflect.get(sourceConfidenceObject, "status") as AssistantSourceConfidenceStatus,
    label: Reflect.get(sourceConfidenceObject, "label") as string,
    detail: Reflect.get(sourceConfidenceObject, "detail") as string,
    checkedAt: Reflect.get(sourceConfidenceObject, "checkedAt") as string | undefined,
    citationUrls: Reflect.get(sourceConfidenceObject, "citationUrls") as string[],
  };
}

function parseAssistantRuntimeMetadata(runtime: unknown): AssistantResponse["runtime"] {
  const runtimeObject = asObjectRecord(runtime);
  if (!runtimeObject) {
    assertRuntimeMetadataError();
  }

  const usageRaw = Reflect.get(runtimeObject, "usage");

  return {
    source: Reflect.get(runtimeObject, "source") as AssistantResponse["runtime"]["source"],
    attemptedModels: Reflect.get(runtimeObject, "attemptedModels") as string[],
    model: Reflect.get(runtimeObject, "model") as string | undefined,
    failureReason: Reflect.get(runtimeObject, "failureReason") as
      | AssistantResponse["runtime"]["failureReason"]
      | undefined,
    groundingSources: Reflect.get(runtimeObject, "groundingSources") as
      | AssistantResponse["runtime"]["groundingSources"]
      | undefined,
    usage: isAssistantResponseRuntimeUsage(usageRaw)
      ? {
          inputTokens: usageRaw.inputTokens,
          outputTokens: usageRaw.outputTokens,
          totalCostUSD: usageRaw.totalCostUSD,
        }
      : undefined,
  };
}

export function parseAssistantResponse(value: unknown): AssistantResponse {
  const responseObject = asObjectRecord(value);
  if (!responseObject) {
    throw new Error("Assistant response must be an object.");
  }

  const mode = Reflect.get(responseObject, "mode");
  const title = Reflect.get(responseObject, "title");
  const summary = Reflect.get(responseObject, "summary");
  const steps = Reflect.get(responseObject, "steps");
  const citations = Reflect.get(responseObject, "citations");
  const lastUpdated = Reflect.get(responseObject, "lastUpdated");
  const safetyNotice = Reflect.get(responseObject, "safetyNotice");
  const sourceConfidence = Reflect.get(responseObject, "sourceConfidence");
  const usedLiveModel = Reflect.get(responseObject, "usedLiveModel");
  const runtime = Reflect.get(responseObject, "runtime");
  const grounding = Reflect.get(responseObject, "grounding");

  validateAssistantResponseMode(mode);
  validateAssistantResponseText(title, summary);
  validateAssistantResponseSteps(steps);
  validateAssistantResponseCitations(citations);
  validateAssistantResponseMetadata(lastUpdated, safetyNotice, usedLiveModel);
  validateAssistantResponseRuntime(runtime);
  validateAssistantResponseGrounding(grounding);
  validateAssistantSourceConfidence(sourceConfidence);

  const parsedResponse: AssistantResponse = {
    mode: mode as AssistantMode,
    title: title as string,
    summary: summary as string,
    steps: steps as string[],
    citations: parseAssistantCitations(citations),
    lastUpdated: lastUpdated as string,
    safetyNotice: safetyNotice as string,
    usedLiveModel: usedLiveModel as boolean,
    runtime: parseAssistantRuntimeMetadata(runtime),
  };

  const parsedGrounding = parseAssistantGroundingMetadata(grounding);
  if (parsedGrounding) {
    parsedResponse.grounding = parsedGrounding;
  }

  const parsedSourceConfidence = parseAssistantSourceConfidence(sourceConfidence);
  if (parsedSourceConfidence) {
    parsedResponse.sourceConfidence = parsedSourceConfidence;
  }

  return parsedResponse;
}

export function parseAssistantModelResponse(value: unknown): AssistantModelResponse {
  const responseObject = asObjectRecord(value);
  if (!responseObject) {
    throw new Error("Assistant model response must be an object.");
  }

  const mode = Reflect.get(responseObject, "mode");
  const title = Reflect.get(responseObject, "title");
  const summary = Reflect.get(responseObject, "summary");
  const steps = Reflect.get(responseObject, "steps");
  const citations = Reflect.get(responseObject, "citations");
  const lastUpdated = Reflect.get(responseObject, "lastUpdated");
  const safetyNotice = Reflect.get(responseObject, "safetyNotice");

  validateAssistantResponseMode(mode);
  validateAssistantResponseText(title, summary);
  validateAssistantResponseSteps(steps);
  validateAssistantResponseCitations(citations);
  if (typeof lastUpdated !== "string" || typeof safetyNotice !== "string") {
    throw new Error("Assistant model response metadata is invalid.");
  }

  return {
    mode: mode as AssistantMode,
    title: title as string,
    summary: summary as string,
    steps: steps as string[],
    citations: parseAssistantCitations(citations),
    lastUpdated: lastUpdated as string,
    safetyNotice: safetyNotice as string,
  };
}
