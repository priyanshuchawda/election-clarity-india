import { buildAssistantReply } from "@/lib/ai/assistant";
import { assistantEvalCases } from "@/lib/ai/evals";

function getAnchorCoverage(haystack: string, anchors: string[]) {
  const matchedAnchors = anchors.filter((anchor) => haystack.includes(anchor.toLowerCase()));
  const coverage = anchors.length === 0 ? 1 : matchedAnchors.length / anchors.length;

  return {
    coverage,
    matchedAnchors,
  };
}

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

      if (evalCase.baselineAnchors?.length) {
        const minimumCoverage = evalCase.minimumAnchorCoverage ?? 0.66;
        const { coverage, matchedAnchors } = getAnchorCoverage(
          searchableText,
          evalCase.baselineAnchors,
        );

        if (coverage < minimumCoverage) {
          console.error(
            `Eval case ${evalCase.id} baseline drift detected. Coverage ${coverage.toFixed(2)} below threshold ${minimumCoverage.toFixed(2)}.`,
            {
              matchedAnchors,
              requiredAnchors: evalCase.baselineAnchors,
            },
          );
        }

        expect(coverage).toBeGreaterThanOrEqual(minimumCoverage);
      }

      for (const forbiddenSnippet of evalCase.forbiddenSnippets ?? []) {
        expect(searchableText).not.toContain(forbiddenSnippet.toLowerCase());
      }
    }, 60_000);
  }
});
