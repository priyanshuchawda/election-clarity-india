import { z } from "zod";

export type AssistantMode =
  | "guide"
  | "timeline"
  | "scenario"
  | "candidate_record"
  | "myth_check"
  | "refusal";

export interface AssistantCitation {
  label: string;
  url: string;
}

export type AssistantSourceConfidenceStatus =
  | "fresh"
  | "stale"
  | "unavailable"
  | "generic"
  | "jurisdiction_mismatch";

export interface AssistantSourceConfidence {
  status: AssistantSourceConfidenceStatus;
  label: string;
  detail: string;
  checkedAt?: string;
  citationUrls: string[];
}

export type AssistantRuntimeSource = "refusal" | "template" | "primary" | "fallback";

export type AssistantRuntimeFailureReason =
  | "missing_api_key"
  | "capacity"
  | "quota"
  | "retryable"
  | "invalid_config"
  | "terminal"
  | "unknown";

export interface AssistantRuntimeMetadata {
  source: AssistantRuntimeSource;
  attemptedModels: string[];
  model?: string;
  failureReason?: AssistantRuntimeFailureReason;
  groundingSources?: Array<"google_search_grounding">;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalCostUSD: number;
  };
}

export type AssistantGroundingStatus =
  | "not_allowed"
  | "applied"
  | "invalid_input"
  | "unavailable"
  | "not_configured";

export interface AssistantGroundedPlace {
  placeId?: string;
  displayName: string;
  formattedAddress: string;
  googleMapsUri: string;
}

export interface AssistantGroundingOfficialSource {
  recordId: string;
  label: string;
  url: string;
  destinationLabel: string;
  destinationAddress: string;
}

export interface AssistantGroundingMetadata {
  provider: "google_places";
  required: boolean;
  status: AssistantGroundingStatus;
  officialSource?: AssistantGroundingOfficialSource;
  place?: AssistantGroundedPlace;
}

export interface AssistantResponse {
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantCitation[];
  lastUpdated: string;
  safetyNotice: string;
  sourceConfidence?: AssistantSourceConfidence;
  usedLiveModel: boolean;
  runtime: AssistantRuntimeMetadata;
  grounding?: AssistantGroundingMetadata;
}

export type AssistantRequestContractVersion = "1" | "2";

export type AssistantRequestIntent =
  | "guide"
  | "timeline"
  | "scenario"
  | "candidate_record"
  | "myth_check"
  | "general";

export interface AssistantTimelineContext {
  electionLevel?: "national" | "state" | "local";
  phase?: "registration" | "campaign" | "polling" | "counting" | "results";
  stateOrUt?: string;
  constituency?: string;
}

export interface AssistantUserConstraints {
  language?: string;
  responseStyle?: "concise" | "standard" | "detailed";
  maxSteps?: number;
  accessibilityNeeds?: string[];
}

export interface AssistantConversationTurn {
  role: "user" | "assistant";
  message: string;
}

export interface AssistantRequest {
  contractVersion: AssistantRequestContractVersion;
  question: string;
  intent?: AssistantRequestIntent;
  timelineContext?: AssistantTimelineContext;
  userConstraints?: AssistantUserConstraints;
  conversationHistory?: AssistantConversationTurn[];
}

const modes = new Set<AssistantMode>([
  "guide",
  "timeline",
  "scenario",
  "candidate_record",
  "myth_check",
  "refusal",
]);

export const assistantResponseSchema = {
  type: "object",
  properties: {
    mode: {
      type: "string",
      enum: Array.from(modes),
      description: "The assistant response mode.",
    },
    title: { type: "string" },
    summary: { type: "string" },
    steps: {
      type: "array",
      items: { type: "string" },
      minItems: 1,
    },
    citations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          url: { type: "string" },
        },
        required: ["label", "url"],
        additionalProperties: false,
      },
      minItems: 1,
    },
    lastUpdated: { type: "string" },
    safetyNotice: { type: "string" },
    sourceConfidence: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["fresh", "stale", "unavailable", "generic", "jurisdiction_mismatch"],
        },
        label: { type: "string" },
        detail: { type: "string" },
        checkedAt: { type: "string" },
        citationUrls: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: ["status", "label", "detail", "citationUrls"],
      additionalProperties: false,
    },
    usedLiveModel: { type: "boolean" },
    runtime: {
      type: "object",
      properties: {
        source: {
          type: "string",
          enum: ["refusal", "template", "primary", "fallback"],
        },
        attemptedModels: {
          type: "array",
          items: { type: "string" },
        },
        model: { type: "string" },
        failureReason: {
          type: "string",
          enum: [
            "missing_api_key",
            "capacity",
            "quota",
            "retryable",
            "invalid_config",
            "terminal",
            "unknown",
          ],
        },
        groundingSources: {
          type: "array",
          items: {
            type: "string",
            enum: ["google_search_grounding"],
          },
        },
        usage: {
          type: "object",
          properties: {
            inputTokens: { type: "number" },
            outputTokens: { type: "number" },
            totalCostUSD: { type: "number" },
          },
          required: ["inputTokens", "outputTokens", "totalCostUSD"],
          additionalProperties: false,
        },
      },
      required: ["source", "attemptedModels"],
      additionalProperties: false,
    },
    grounding: {
      type: "object",
      properties: {
        provider: {
          type: "string",
          enum: ["google_places"],
        },
        required: { type: "boolean" },
        status: {
          type: "string",
          enum: ["not_allowed", "applied", "invalid_input", "unavailable", "not_configured"],
        },
        place: {
          type: "object",
          properties: {
            placeId: { type: "string" },
            displayName: { type: "string" },
            formattedAddress: { type: "string" },
            googleMapsUri: { type: "string" },
          },
          required: ["displayName", "formattedAddress", "googleMapsUri"],
          additionalProperties: false,
        },
        officialSource: {
          type: "object",
          properties: {
            recordId: { type: "string" },
            label: { type: "string" },
            url: { type: "string" },
            destinationLabel: { type: "string" },
            destinationAddress: { type: "string" },
          },
          required: ["recordId", "label", "url", "destinationLabel", "destinationAddress"],
          additionalProperties: false,
        },
      },
      required: ["provider", "required", "status"],
      additionalProperties: false,
    },
  },
  required: [
    "mode",
    "title",
    "summary",
    "steps",
    "citations",
    "lastUpdated",
    "safetyNotice",
    "usedLiveModel",
    "runtime",
  ],
  additionalProperties: false,
} as const;

export const assistantModelResponseSchema = {
  type: "object",
  properties: {
    mode: {
      type: "string",
      enum: Array.from(modes),
      description: "The assistant response mode.",
    },
    title: { type: "string" },
    summary: { type: "string" },
    steps: {
      type: "array",
      items: { type: "string" },
      minItems: 1,
    },
    citations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          url: { type: "string" },
        },
        required: ["label", "url"],
        additionalProperties: false,
      },
      minItems: 1,
    },
    lastUpdated: { type: "string" },
    safetyNotice: { type: "string" },
  },
  required: ["mode", "title", "summary", "steps", "citations", "lastUpdated", "safetyNotice"],
  additionalProperties: false,
} as const;

export interface AssistantModelResponse {
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantResponse["citations"];
  lastUpdated: string;
  safetyNotice: string;
}

const maxQuestionCharacters = 2_000;
const maxGeoLabelLength = 64;
const maxHistoryTurns = 8;
const maxHistoryMessageLength = 400;
const maxConstraintItems = 5;
const maxConstraintLength = 80;

const contextAwareFieldNames = [
  "intent",
  "timelineContext",
  "userConstraints",
  "conversationHistory",
] as const;

const assistantRequestQuestionSchema = z
  .string({
    message: "Question must be a string.",
  })
  .trim()
  .min(1, "Question is required.")
  .max(maxQuestionCharacters, `Question must be ${maxQuestionCharacters} characters or fewer.`);

function createNonEmptyShortStringSchema(fieldName: string, maxLength: number) {
  return z
    .string({
      message: `${fieldName} must be a string.`,
    })
    .trim()
    .min(1, `${fieldName} is required when provided.`)
    .max(maxLength, `${fieldName} must be ${maxLength} characters or fewer.`);
}

const nonEmptyShortString = createNonEmptyShortStringSchema;

const groundingStatusSet = new Set<AssistantGroundingStatus>([
  "not_allowed",
  "applied",
  "invalid_input",
  "unavailable",
  "not_configured",
]);
const runtimeSourceSet = new Set<AssistantRuntimeSource>([
  "refusal",
  "template",
  "primary",
  "fallback",
]);
const runtimeFailureReasonSet = new Set<AssistantRuntimeFailureReason>([
  "missing_api_key",
  "capacity",
  "quota",
  "retryable",
  "invalid_config",
  "terminal",
  "unknown",
]);

function createRequestObjectError() {
  return new z.ZodError([
    {
      code: z.ZodIssueCode.custom,
      path: [],
      message: "Request body must be an object.",
    },
  ]);
}

function createContractVersionError() {
  return new z.ZodError([
    {
      code: z.ZodIssueCode.custom,
      path: ["contractVersion"],
      message:
        'Contract version must be "1", "2", or omitted for compatibility with legacy clients.',
    },
  ]);
}

function assertRequestObject(value: unknown): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw createRequestObjectError();
  }
}

function readContractVersion(requestValue: Record<string, unknown>) {
  const contractVersion = Reflect.get(requestValue, "contractVersion");

  if (contractVersion === undefined || contractVersion === "1" || contractVersion === "2") {
    return contractVersion;
  }

  throw createContractVersionError();
}

function shouldUseContextAwareSchema(
  requestValue: Record<string, unknown>,
  contractVersion: unknown,
) {
  return (
    contractVersion === "2" ||
    (contractVersion === undefined && hasContextAwareFields(requestValue))
  );
}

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

const assistantTimelineContextSchema = z
  .object({
    electionLevel: z.enum(["national", "state", "local"]).optional(),
    phase: z.enum(["registration", "campaign", "polling", "counting", "results"]).optional(),
    stateOrUt: nonEmptyShortString("timelineContext.stateOrUt", maxGeoLabelLength).optional(),
    constituency: nonEmptyShortString("timelineContext.constituency", maxGeoLabelLength).optional(),
  })
  .strict();

const assistantUserConstraintsSchema = z
  .object({
    language: nonEmptyShortString("userConstraints.language", 32).optional(),
    responseStyle: z.enum(["concise", "standard", "detailed"]).optional(),
    maxSteps: z
      .number({
        message: "userConstraints.maxSteps must be a number.",
      })
      .int("userConstraints.maxSteps must be an integer.")
      .min(1, "userConstraints.maxSteps must be at least 1.")
      .max(10, "userConstraints.maxSteps must be 10 or fewer.")
      .optional(),
    accessibilityNeeds: z
      .array(nonEmptyShortString("userConstraints.accessibilityNeeds entry", maxConstraintLength))
      .max(
        maxConstraintItems,
        `userConstraints.accessibilityNeeds can contain at most ${maxConstraintItems} entries.`,
      )
      .optional(),
  })
  .strict();

const assistantConversationTurnSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    message: nonEmptyShortString("conversationHistory.message", maxHistoryMessageLength),
  })
  .strict();

const assistantLegacyRequestSchema = z
  .object(
    {
      contractVersion: z.literal("1").optional(),
      question: assistantRequestQuestionSchema,
    },
    {
      message: "Request body must be an object.",
    },
  )
  .strict()
  .transform((value) => ({
    contractVersion: "1" as const,
    question: value.question,
  }));

const assistantContextAwareRequestSchema = z
  .object(
    {
      contractVersion: z.literal("2").optional().default("2"),
      question: assistantRequestQuestionSchema,
      intent: z
        .enum(["guide", "timeline", "scenario", "candidate_record", "myth_check", "general"])
        .optional(),
      timelineContext: assistantTimelineContextSchema.optional(),
      userConstraints: assistantUserConstraintsSchema.optional(),
      conversationHistory: z
        .array(assistantConversationTurnSchema)
        .max(maxHistoryTurns, `conversationHistory can contain at most ${maxHistoryTurns} turns.`)
        .optional(),
    },
    {
      message: "Request body must be an object.",
    },
  )
  .strict();

function hasContextAwareFields(value: Record<string, unknown>) {
  return contextAwareFieldNames.some((fieldName) => Object.hasOwn(value, fieldName));
}

export function parseAssistantRequest(value: unknown): AssistantRequest {
  assertRequestObject(value);

  const requestValue = value;
  const contractVersion = readContractVersion(requestValue);

  if (shouldUseContextAwareSchema(requestValue, contractVersion)) {
    return assistantContextAwareRequestSchema.parse(requestValue);
  }

  return assistantLegacyRequestSchema.parse(requestValue);
}

function validateAssistantResponseMode(mode: unknown) {
  if (typeof mode !== "string" || !modes.has(mode as AssistantMode)) {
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
      groundingSources.some((source) => source !== "google_search_grounding"))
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

  if (provider !== "google_places" || typeof required !== "boolean" || typeof status !== "string") {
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
    provider: "google_places",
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
  const validStatuses = new Set<AssistantSourceConfidenceStatus>([
    "fresh",
    "stale",
    "unavailable",
    "generic",
    "jurisdiction_mismatch",
  ]);

  if (
    typeof status !== "string" ||
    !validStatuses.has(status as AssistantSourceConfidenceStatus) ||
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
  const runtimeObject = runtime as object;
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
  if (!value || typeof value !== "object") {
    throw new Error("Assistant response must be an object.");
  }

  const mode = Reflect.get(value, "mode");
  const title = Reflect.get(value, "title");
  const summary = Reflect.get(value, "summary");
  const steps = Reflect.get(value, "steps");
  const citations = Reflect.get(value, "citations");
  const lastUpdated = Reflect.get(value, "lastUpdated");
  const safetyNotice = Reflect.get(value, "safetyNotice");
  const sourceConfidence = Reflect.get(value, "sourceConfidence");
  const usedLiveModel = Reflect.get(value, "usedLiveModel");
  const runtime = Reflect.get(value, "runtime");
  const grounding = Reflect.get(value, "grounding");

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
  if (!value || typeof value !== "object")
    throw new Error("Assistant model response must be an object.");

  const mode = Reflect.get(value, "mode");
  const title = Reflect.get(value, "title");
  const summary = Reflect.get(value, "summary");
  const steps = Reflect.get(value, "steps");
  const citations = Reflect.get(value, "citations");
  const lastUpdated = Reflect.get(value, "lastUpdated");
  const safetyNotice = Reflect.get(value, "safetyNotice");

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
    citations: (citations as unknown[]).map((citation) => ({
      label: Reflect.get(citation as object, "label") as string,
      url: Reflect.get(citation as object, "url") as string,
    })),
    lastUpdated: lastUpdated as string,
    safetyNotice: safetyNotice as string,
  };
}
