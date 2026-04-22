import { ASSISTANT_REFUSAL_NOTICE, refusalPatterns } from "@/lib/safety/policy";

export function classifyQuestion(question: string) {
  const refusal = refusalPatterns.some((pattern) => pattern.test(question));

  return {
    refusal,
    notice: ASSISTANT_REFUSAL_NOTICE,
  };
}
