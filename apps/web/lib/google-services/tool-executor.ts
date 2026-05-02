import { publicToolFailure, type FunctionCallResult } from "./tool-sanitizer";
import { toolExecutors } from "./tools";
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
  const executor = toolExecutors[name];

  return executor ? executor(args) : publicToolFailure(name, "Unknown assistant tool requested.");
}
