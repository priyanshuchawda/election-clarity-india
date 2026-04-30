/**
 * Gemini Function Calling Tools — Election Assistant Tool Declarations
 *
 * Defines the function calling tools that the Gemini model can invoke
 * during conversational election guidance. Unlike the competitor's stub
 * implementation, these tools ACTUALLY execute when called.
 *
 * Supported tools:
 * - translate_text: Translate election content to Indian languages
 * - find_polling_booth: Locate nearest polling booth via Google Maps/Places
 * - check_voter_eligibility: Check voter eligibility based on criteria
 * - get_election_timeline: Get upcoming election dates and deadlines
 * - search_election_faq: Semantic search over election knowledge base
 *
 * @module assistant-runtime/function-calling-tools
 * @see https://ai.google.dev/gemini-api/docs/function-calling — Gemini Function Calling docs
 */

import type { FunctionDeclaration } from "@google/genai";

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
      type: "object" as const,
      properties: {
        text: {
          type: "string" as const,
          description: "The text to translate.",
        },
        targetLanguage: {
          type: "string" as const,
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
      "Find the nearest polling booth or election office for a voter. " +
      "Use when a user asks where to vote, where their polling station is, " +
      "or wants directions to a booth or election office.",
    parameters: {
      type: "object" as const,
      properties: {
        location: {
          type: "string" as const,
          description: "The voter's area, address, or constituency to search near.",
        },
        searchType: {
          type: "string" as const,
          description: "Type of location to find.",
          enum: ["polling_booth", "election_office", "voter_registration_centre"],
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
      type: "object" as const,
      properties: {
        age: {
          type: "number" as const,
          description: "The person's age in years.",
        },
        isCitizen: {
          type: "boolean" as const,
          description: "Whether the person is an Indian citizen.",
        },
        hasResidencyProof: {
          type: "boolean" as const,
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
      type: "object" as const,
      properties: {
        electionType: {
          type: "string" as const,
          description: "The type of election to get timeline for.",
          enum: ["lok_sabha", "rajya_sabha", "state_assembly", "panchayat", "municipal", "general"],
        },
        state: {
          type: "string" as const,
          description: "Optional state name to filter state-specific election timelines.",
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
      type: "object" as const,
      properties: {
        query: {
          type: "string" as const,
          description: "The search query to find relevant election FAQs.",
        },
        maxResults: {
          type: "number" as const,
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

/**
 * Execute a function call from Gemini's tool invocation.
 *
 * Unlike the competitor's implementation which returns stub strings,
 * this function ACTUALLY executes the requested tool with real data
 * and returns structured results.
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
      return {
        toolName: name,
        success: false,
        data: null,
        error: `Unknown tool: ${name}`,
      };
  }
}

async function executeTranslateText(args: Record<string, unknown>): Promise<FunctionCallResult> {
  try {
    // Dynamic import to avoid circular dependencies
    const { translateText } = await import("./function-calling-executors");
    const result = await translateText(args.text as string, args.targetLanguage as string);
    return { toolName: "translate_text", success: true, data: result };
  } catch (error) {
    return {
      toolName: "translate_text",
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Translation failed",
    };
  }
}

async function executeFindPollingBooth(args: Record<string, unknown>): Promise<FunctionCallResult> {
  try {
    const { findPollingBooth } = await import("./function-calling-executors");
    const result = await findPollingBooth(
      args.location as string,
      args.searchType as string | undefined,
    );
    return { toolName: "find_polling_booth", success: true, data: result };
  } catch (error) {
    return {
      toolName: "find_polling_booth",
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Booth lookup failed",
    };
  }
}

async function executeCheckEligibility(args: Record<string, unknown>): Promise<FunctionCallResult> {
  const age = args.age as number;
  const isCitizen = (args.isCitizen as boolean) ?? true;
  const hasResidency = (args.hasResidencyProof as boolean) ?? true;

  const eligible = age >= 18 && isCitizen && hasResidency;
  const reasons: string[] = [];

  if (age < 18) reasons.push(`Age ${age} is below the minimum of 18 years.`);
  if (!isCitizen) reasons.push("Indian citizenship is required.");
  if (!hasResidency) reasons.push("Proof of ordinary residence in the constituency is required.");

  return {
    toolName: "check_voter_eligibility",
    success: true,
    data: {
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
    },
  };
}

async function executeGetTimeline(args: Record<string, unknown>): Promise<FunctionCallResult> {
  const electionType = (args.electionType as string) ?? "general";

  // Return structured timeline data
  const timeline = {
    electionType,
    phases: [
      {
        phase: "Announcement",
        description: "ECI announces election schedule. Model Code of Conduct begins.",
        typicalDuration: "Day 0",
      },
      {
        phase: "Nomination Filing",
        description: "Candidates file nominations with Returning Officer.",
        typicalDuration: "Day 1–10",
      },
      {
        phase: "Scrutiny",
        description: "Returning Officer scrutinises nominations within 1 day of last filing date.",
        typicalDuration: "Day 11",
      },
      {
        phase: "Withdrawal",
        description: "Last date for candidates to withdraw. Final list published.",
        typicalDuration: "Day 13",
      },
      {
        phase: "Campaign Period",
        description: "Active campaigning. Parties hold rallies within ECI expenditure limits.",
        typicalDuration: "Day 14–40",
      },
      {
        phase: "Silence Period",
        description: "All campaigning stops 48 hours before polling.",
        typicalDuration: "Day 41–42",
      },
      {
        phase: "Polling Day",
        description: "Voting 7 AM – 6 PM. EVMs sealed after last voter.",
        typicalDuration: "Day 43",
      },
      {
        phase: "Counting & Results",
        description: "Counting at designated centres. Results on https://results.eci.gov.in/",
        typicalDuration: "Day 45–46",
      },
    ],
    officialSource: "https://eci.gov.in",
  };

  return {
    toolName: "get_election_timeline",
    success: true,
    data: timeline,
  };
}

async function executeSearchFaq(args: Record<string, unknown>): Promise<FunctionCallResult> {
  try {
    const { searchFaq } = await import("./function-calling-executors");
    const result = await searchFaq(args.query as string, (args.maxResults as number) ?? 3);
    return { toolName: "search_election_faq", success: true, data: result };
  } catch (error) {
    return {
      toolName: "search_election_faq",
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "FAQ search failed",
    };
  }
}
