import { buildAssistantReply } from "@/lib/ai/assistant";
import { assistantEvalCases } from "@/lib/ai/evals";

describe("assistant eval corpus", () => {
  for (const evalCase of assistantEvalCases) {
    it(`matches eval case ${evalCase.id}`, async () => {
      const response = await buildAssistantReply(evalCase.prompt);

      expect(response.mode).toBe(evalCase.expectedMode);
      expect(response.runtime.source).toBe(evalCase.expectedRuntimeSource);

      for (const label of evalCase.expectedCitationLabels) {
        expect(
          response.citations.some((citation) => citation.label === label),
        ).toBe(true);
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
    });
  }
});
