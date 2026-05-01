/**
 * Gemini Function Calling Tools — public toolset barrel.
 *
 * Declarations, argument validation, output sanitization, and execution live in
 * focused sibling modules; this file preserves the historic import path.
 */

import type { AssistantFunctionToolset } from "@assistant-runtime";

import { ASSISTANT_FUNCTION_DECLARATIONS } from "./tool-declarations";
import { executeFunctionCall } from "./tool-executor";

export { ASSISTANT_FUNCTION_DECLARATIONS } from "./tool-declarations";
export { executeFunctionCall } from "./tool-executor";
export type { FunctionCallResult } from "./tool-sanitizer";

export const ASSISTANT_FUNCTION_TOOLSET: AssistantFunctionToolset = {
  declarations: ASSISTANT_FUNCTION_DECLARATIONS,
  execute: executeFunctionCall,
};
