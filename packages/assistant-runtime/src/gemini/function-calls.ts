import type { FunctionCall, Part } from "@google/genai";

import type { AssistantFunctionToolExecution, AssistantFunctionToolset } from "./runtime-response";

function normalizeFunctionCall(functionCall: FunctionCall, index: number) {
  const name = functionCall.name?.trim();

  return {
    id: functionCall.id ?? `assistant-tool-${index}`,
    name: name && name.length > 0 ? name : "unknown_tool",
    args: functionCall.args ?? {},
  };
}

function toFunctionResponsePart(
  call: ReturnType<typeof normalizeFunctionCall>,
  result: AssistantFunctionToolExecution,
): Part {
  return {
    functionResponse: {
      id: call.id,
      name: call.name,
      response: {
        output: {
          toolName: result.toolName,
          success: result.success,
          data: result.data,
        },
        ...(result.error ? { error: result.error } : {}),
      },
    },
  };
}

export async function executeAssistantFunctionCalls(
  functionCalls: FunctionCall[] | undefined,
  functionToolset: AssistantFunctionToolset | undefined,
) {
  if (!functionCalls?.length || !functionToolset) {
    return { parts: [] as Part[], results: [] as AssistantFunctionToolExecution[] };
  }

  const allowedToolNames = new Set(functionToolset.declarations.map((tool) => tool.name));
  const results: AssistantFunctionToolExecution[] = [];
  const parts: Part[] = [];

  for (const [index, functionCall] of functionCalls.entries()) {
    const call = normalizeFunctionCall(functionCall, index);
    const result = allowedToolNames.has(call.name)
      ? await functionToolset.execute(call.name, call.args)
      : {
          toolName: call.name,
          success: false,
          data: null,
          error: "Unknown assistant tool requested.",
        };

    results.push(result);
    parts.push(toFunctionResponsePart(call, result));
  }

  return { parts, results };
}
