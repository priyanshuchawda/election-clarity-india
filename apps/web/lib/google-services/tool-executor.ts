import { resolveOfficialTimelineRecords } from "@/lib/election/timeline-records";

import {
  isAllowedToolValue,
  isFiniteToolNumber,
  isNonEmptyToolString,
  isOptionalToolBoolean,
  isOptionalToolString,
  pollingSearchTypes,
  timelineElectionTypes,
} from "./tool-argument-schemas";
import {
  publicExecutionFailure,
  publicInvalidArguments,
  publicToolFailure,
  sanitizeToolData,
  type FunctionCallResult,
} from "./tool-sanitizer";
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
