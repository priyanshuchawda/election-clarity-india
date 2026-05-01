/**
 * Gemini Function Calling Tools — Election Assistant Tool Declarations
 *
 * Defines the function calling tools that the Gemini model can invoke
 * during conversational election guidance. Execution is server-side only
 * through the typed allowlist exported by this module.
 *
 * Supported tools:
 * - translate_text: Translate election content to Indian languages
 * - find_polling_booth: Provide official booth lookup guidance and safe navigation boundaries
 * - check_voter_eligibility: Check voter eligibility based on criteria
 * - get_election_timeline: Get upcoming election dates and deadlines
 * - search_election_faq: Semantic search over election knowledge base
 *
 * @module assistant-runtime/function-calling-tools
 * @see https://ai.google.dev/gemini-api/docs/function-calling — Gemini Function Calling docs
 */

import { Type, type FunctionDeclaration } from "@google/genai";
import type { AssistantFunctionToolset } from "@assistant-runtime";
import { resolveOfficialTimelineRecords } from "@/lib/election/timeline-records";

/**
 * Tool declarations for Gemini function calling.
 *
 * These schemas define the tools that Gemini can choose to invoke
 * during a conversation. Each tool has a clear name, description,
 * and typed parameter schema.
 */
export const ASSISTANT_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "translate_text",
    description:
      "Translate election-related text into one of 12 supported Indian languages. " +
      "Use when a user asks for information in a specific language or mentions needing " +
      "content in Hindi, Bengali, Telugu, Tamil, Marathi, Gujarati, Kannada, Malayalam, " +
      "Punjabi, Odia, or Urdu.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: {
          type: Type.STRING,
          description: "The text to translate.",
        },
        targetLanguage: {
          type: Type.STRING,
          description:
            "ISO 639-1 language code for the target language. " +
            "Supported: hi (Hindi), bn (Bengali), te (Telugu), mr (Marathi), " +
            "ta (Tamil), gu (Gujarati), kn (Kannada), ml (Malayalam), " +
            "pa (Punjabi), or (Odia), ur (Urdu).",
          enum: ["hi", "bn", "te", "mr", "ta", "gu", "kn", "ml", "pa", "or", "ur"],
        },
      },
      required: ["text", "targetLanguage"],
    },
  },
  {
    name: "find_polling_booth",
    description:
      "Explain how to find an official polling booth or election office through ECI/state " +
      "election services. This tool does not assign, verify, or discover a user's booth and " +
      "must not use generic map search as election truth.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        location: {
          type: Type.STRING,
          description:
            "Optional area, address, constituency, or already verified official destination context.",
        },
        searchType: {
          type: Type.STRING,
          description:
            "The official lookup path requested. Use official_booth_lookup for assigned booth questions.",
          enum: ["official_booth_lookup", "official_election_office", "voter_service_portal"],
        },
      },
      required: ["location"],
    },
  },
  {
    name: "check_voter_eligibility",
    description:
      "Check if a person is eligible to vote in Indian elections based on " +
      "their age, citizenship, and other criteria. Use when a user asks about " +
      "eligibility, age requirements, or whether they can vote.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        age: {
          type: Type.NUMBER,
          description: "The person's age in years.",
        },
        isCitizen: {
          type: Type.BOOLEAN,
          description: "Whether the person is an Indian citizen.",
        },
        hasResidencyProof: {
          type: Type.BOOLEAN,
          description: "Whether the person has proof of ordinary residence in their constituency.",
        },
      },
      required: ["age"],
    },
  },
  {
    name: "get_election_timeline",
    description:
      "Get key dates, deadlines, and milestones for upcoming Indian elections. " +
      "Use when a user asks about election dates, registration deadlines, " +
      "polling schedules, or counting day information.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        electionType: {
          type: Type.STRING,
          description: "The type of election to get timeline for.",
          enum: ["lok_sabha", "rajya_sabha", "state_assembly", "panchayat", "municipal", "general"],
        },
        state: {
          type: Type.STRING,
          description: "Optional state name to filter state-specific election timelines.",
        },
        constituency: {
          type: Type.STRING,
          description:
            "Optional constituency name. Include state when using this to avoid ambiguous matches.",
        },
      },
    },
  },
  {
    name: "search_election_faq",
    description:
      "Search the election knowledge base for relevant FAQs using semantic " +
      "similarity. Use when a user asks a general question about Indian " +
      "elections that might match existing FAQ content.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: "The search query to find relevant election FAQs.",
        },
        maxResults: {
          type: Type.NUMBER,
          description: "Maximum number of FAQ results to return. Defaults to 3.",
        },
      },
      required: ["query"],
    },
  },
];

/** Result of executing a function call tool. */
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

function sanitizeToolData(value: unknown, depth = 0): unknown {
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

function publicToolFailure(toolName: string, error: string): FunctionCallResult {
  return {
    toolName,
    success: false,
    data: null,
    error,
  };
}

function publicExecutionFailure(toolName: string): FunctionCallResult {
  return publicToolFailure(toolName, `${toolName} is temporarily unavailable.`);
}

function publicInvalidArguments(toolName: string): FunctionCallResult {
  return publicToolFailure(toolName, "Invalid assistant tool arguments.");
}

function isNonEmptyToolString(value: unknown, maxLength = 1_000): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

function isOptionalToolString(value: unknown, maxLength = 120): value is string | undefined {
  return value === undefined || (typeof value === "string" && value.length <= maxLength);
}

function isFiniteToolNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isOptionalToolBoolean(value: unknown): value is boolean | undefined {
  return value === undefined || typeof value === "boolean";
}

function isAllowedToolValue<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && allowed.includes(value as T);
}

const pollingSearchTypes = [
  "official_booth_lookup",
  "official_election_office",
  "voter_service_portal",
  "election_office",
  "voter_registration_centre",
] as const;

const timelineElectionTypes = [
  "lok_sabha",
  "rajya_sabha",
  "state_assembly",
  "panchayat",
  "municipal",
  "general",
] as const;

/**
 * Execute a function call from Gemini's tool invocation.
 *
 * Executes requested tools with sanitized structured output. Raw provider
 * failures are not returned to the model or client.
 *
 * @param name - The function/tool name to execute.
 * @param args - The arguments passed by Gemini.
 * @returns A FunctionCallResult with real execution output.
 */
export async function executeFunctionCall(
  name: string,
  args: Record<string, unknown>,
): Promise<FunctionCallResult> {
  switch (name) {
    case "translate_text":
      return executeTranslateText(args);
    case "find_polling_booth":
      return executeFindPollingBooth(args);
    case "check_voter_eligibility":
      return executeCheckEligibility(args);
    case "get_election_timeline":
      return executeGetTimeline(args);
    case "search_election_faq":
      return executeSearchFaq(args);
    default:
      return publicToolFailure(name, "Unknown assistant tool requested.");
  }
}

async function executeTranslateText(args: Record<string, unknown>): Promise<FunctionCallResult> {
  if (
    !isNonEmptyToolString(args.text) ||
    !isAllowedToolValue(args.targetLanguage, [
      "hi",
      "bn",
      "te",
      "mr",
      "ta",
      "gu",
      "kn",
      "ml",
      "pa",
      "or",
      "ur",
    ])
  ) {
    return publicInvalidArguments("translate_text");
  }

  try {
    // Dynamic import to avoid circular dependencies
    const { translateText } = await import("./function-calling-executors");
    const result = await translateText(args.text, args.targetLanguage);
    return { toolName: "translate_text", success: true, data: sanitizeToolData(result) };
  } catch (_error) {
    return publicExecutionFailure("translate_text");
  }
}

async function executeFindPollingBooth(args: Record<string, unknown>): Promise<FunctionCallResult> {
  if (
    !isNonEmptyToolString(args.location, 220) ||
    !isOptionalToolString(args.searchType, 80) ||
    (args.searchType !== undefined && !isAllowedToolValue(args.searchType, pollingSearchTypes))
  ) {
    return publicInvalidArguments("find_polling_booth");
  }

  try {
    const { findPollingBooth } = await import("./function-calling-executors");
    const result = await findPollingBooth(args.location, args.searchType);
    return { toolName: "find_polling_booth", success: true, data: sanitizeToolData(result) };
  } catch (_error) {
    return publicExecutionFailure("find_polling_booth");
  }
}

async function executeCheckEligibility(args: Record<string, unknown>): Promise<FunctionCallResult> {
  if (
    !isFiniteToolNumber(args.age) ||
    args.age < 0 ||
    args.age > 130 ||
    !isOptionalToolBoolean(args.isCitizen) ||
    !isOptionalToolBoolean(args.hasResidencyProof)
  ) {
    return publicInvalidArguments("check_voter_eligibility");
  }

  const age = args.age;
  const isCitizen = args.isCitizen ?? true;
  const hasResidency = args.hasResidencyProof ?? true;

  const eligible = age >= 18 && isCitizen && hasResidency;
  const reasons: string[] = [];

  if (age < 18) reasons.push(`Age ${age} is below the minimum of 18 years.`);
  if (!isCitizen) reasons.push("Indian citizenship is required.");
  if (!hasResidency) reasons.push("Proof of ordinary residence in the constituency is required.");

  return {
    toolName: "check_voter_eligibility",
    success: true,
    data: sanitizeToolData({
      eligible,
      age,
      isCitizen,
      hasResidencyProof: hasResidency,
      reasons: eligible
        ? ["You meet all eligibility criteria to vote in Indian elections."]
        : reasons,
      nextSteps: eligible
        ? [
            "Check your registration at https://voters.eci.gov.in/",
            "If not registered, fill Form 6 at https://www.nvsp.in/Forms/Forms/form6",
          ]
        : age < 18
          ? [`You will be eligible to vote once you turn 18.`]
          : ["Contact your local ERO office for assistance."],
      officialSource: "https://voters.eci.gov.in/",
    }),
  };
}

async function executeGetTimeline(args: Record<string, unknown>): Promise<FunctionCallResult> {
  if (
    (args.electionType !== undefined &&
      !isAllowedToolValue(args.electionType, timelineElectionTypes)) ||
    !isOptionalToolString(args.state, 64) ||
    !isOptionalToolString(args.constituency, 64)
  ) {
    return publicInvalidArguments("get_election_timeline");
  }

  const electionType = (args.electionType ?? "general") as (typeof timelineElectionTypes)[number];
  const electionId =
    electionType === "lok_sabha" || electionType === "general" ? "lok-sabha-2024" : undefined;
  const resolution = resolveOfficialTimelineRecords({
    electionId,
    stateOrUt: args.state,
    constituency: args.constituency,
  });
  const selectedRecords =
    resolution.records.length > 0 ? resolution.records : resolution.fallbackRecords;

  const timeline = {
    electionType,
    electionId: electionId ?? null,
    status: resolution.status,
    jurisdiction: resolution.requestedJurisdiction ?? "National",
    message: resolution.message,
    freshnessStatus: resolution.freshnessStatus,
    records: selectedRecords.map((record) => ({
      id: record.id,
      electionName: record.electionName,
      jurisdiction:
        [record.constituency, record.stateOrUt].filter(Boolean).join(", ") || record.electionLevel,
      phase: record.phaseName,
      phaseCode: record.phaseCode,
      dateLabel: record.dateLabel,
      startDate: record.startDate,
      endDate: record.endDate,
      status: record.status,
      summary: record.summary,
      source: {
        label: record.sourceLabel,
        url: record.sourceUrl,
        lastVerifiedAt: record.lastVerifiedAt,
        freshnessStatus: record.freshnessStatus,
        freshnessReason: record.freshnessReason,
      },
    })),
    limitation:
      resolution.status === "matched"
        ? "These are loaded official records, not a live all-India election schedule."
        : "No matching local official timeline is loaded; use the cited national fallback records and official source links before acting on local dates.",
  };

  return {
    toolName: "get_election_timeline",
    success: true,
    data: sanitizeToolData(timeline),
  };
}

async function executeSearchFaq(args: Record<string, unknown>): Promise<FunctionCallResult> {
  if (
    !isNonEmptyToolString(args.query, 500) ||
    (args.maxResults !== undefined &&
      (!isFiniteToolNumber(args.maxResults) ||
        !Number.isInteger(args.maxResults) ||
        args.maxResults < 1 ||
        args.maxResults > 5))
  ) {
    return publicInvalidArguments("search_election_faq");
  }

  try {
    const { searchFaq } = await import("./function-calling-executors");
    const result = await searchFaq(args.query, (args.maxResults ?? 3) as number);
    return { toolName: "search_election_faq", success: true, data: sanitizeToolData(result) };
  } catch (_error) {
    return publicExecutionFailure("search_election_faq");
  }
}

export const ASSISTANT_FUNCTION_TOOLSET: AssistantFunctionToolset = {
  declarations: ASSISTANT_FUNCTION_DECLARATIONS,
  execute: executeFunctionCall,
};
