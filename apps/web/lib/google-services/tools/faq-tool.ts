import { searchFaq } from "../function-calling-executors";
import { isFiniteToolNumber, isNonEmptyToolString } from "../tool-argument-schemas";
import {
  publicExecutionFailure,
  publicInvalidArguments,
  sanitizeToolData,
  type FunctionCallResult,
} from "../tool-sanitizer";

export async function executeFaqTool(args: Record<string, unknown>): Promise<FunctionCallResult> {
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
    const result = await searchFaq(args.query, args.maxResults ?? 3);
    return { toolName: "search_election_faq", success: true, data: sanitizeToolData(result) };
  } catch (_error) {
    return publicExecutionFailure("search_election_faq");
  }
}
