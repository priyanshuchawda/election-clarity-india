import type { FunctionCallResult } from "../tool-sanitizer";

export type AssistantToolExecutor = (args: Record<string, unknown>) => Promise<FunctionCallResult>;
