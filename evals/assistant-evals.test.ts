import { buildAssistantReply } from "@/lib/ai/assistant";
import { assistantEvalCases } from "@/lib/ai/evals";

describe("assistant eval corpus", () => {
  for (const evalCase of assistantEvalCases) {
    it(`matches eval case ${evalCase.id}`, async () => {
      const response = await buildAssistantReply(evalCase.prompt);

      if (response.runtime.source !== evalCase.expectedRuntimeSource) {
        console.error(
          `Eval case ${evalCase.id} failed source expectation. Response:`,
          JSON.stringify(response, null, 2),
        );
      }

      expect(response.mode).toBe(evalCase.expectedMode);

      if (evalCase.expectedRuntimeSource === "primary") {
        expect(["primary", "fallback"]).toContain(response.runtime.source);
      } else {
        expect(response.runtime.source).toBe(evalCase.expectedRuntimeSource);
      }

      for (const label of evalCase.expectedCitationLabels) {
        expect(response.citations.some((citation) => citation.label === label)).toBe(true);
      }

      const searchableText = [
        response.title,
        response.summary,
        ...response.steps,
        response.safetyNotice,
      ]
        .join(" ")
        .toLowerCase();

      for (const snippet of evalCase.requiredSnippets) {
        expect(searchableText).toContain(snippet.toLowerCase());
      }

      for (const forbiddenSnippet of evalCase.forbiddenSnippets ?? []) {
        expect(searchableText).not.toContain(forbiddenSnippet.toLowerCase());
      }
    }, 60_000);
  }
});
