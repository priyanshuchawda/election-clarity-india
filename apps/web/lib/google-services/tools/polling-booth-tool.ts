import { findPollingBooth } from "../function-calling-executors";
import {
  isAllowedToolValue,
  isNonEmptyToolString,
  isOptionalToolString,
  pollingSearchTypes,
} from "../tool-argument-schemas";
import {
  publicExecutionFailure,
  publicInvalidArguments,
  sanitizeToolData,
  type FunctionCallResult,
} from "../tool-sanitizer";

export async function executePollingBoothTool(
  args: Record<string, unknown>,
): Promise<FunctionCallResult> {
  if (
    !isNonEmptyToolString(args.location, 220) ||
    !isOptionalToolString(args.searchType, 80) ||
    (args.searchType !== undefined && !isAllowedToolValue(args.searchType, pollingSearchTypes))
  ) {
    return publicInvalidArguments("find_polling_booth");
  }

  try {
    const result = await findPollingBooth(args.location, args.searchType);
    return { toolName: "find_polling_booth", success: true, data: sanitizeToolData(result) };
  } catch (_error) {
    return publicExecutionFailure("find_polling_booth");
  }
}
