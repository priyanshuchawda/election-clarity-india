import { translateText } from "../function-calling-executors";
import { isAllowedToolValue, isNonEmptyToolString } from "../tool-argument-schemas";
import {
  publicExecutionFailure,
  publicInvalidArguments,
  sanitizeToolData,
  type FunctionCallResult,
} from "../tool-sanitizer";

const translationTargetLanguages = [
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
] as const;

export async function executeTranslateTool(
  args: Record<string, unknown>,
): Promise<FunctionCallResult> {
  if (
    !isNonEmptyToolString(args.text) ||
    !isAllowedToolValue(args.targetLanguage, translationTargetLanguages)
  ) {
    return publicInvalidArguments("translate_text");
  }

  try {
    const result = await translateText(args.text, args.targetLanguage);
    return { toolName: "translate_text", success: true, data: sanitizeToolData(result) };
  } catch (_error) {
    return publicExecutionFailure("translate_text");
  }
}
