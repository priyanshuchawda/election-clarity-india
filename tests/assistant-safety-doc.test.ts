import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("assistant safety doc", () => {
  const docPath = resolve(__dirname, "../docs/ASSISTANT_SAFETY.md");
  const readmePath = resolve(__dirname, "../README.md");
  const referencedPaths = [
    "apps/web/lib/safety/policy.ts",
    "apps/web/lib/safety/classifier.ts",
    "apps/web/lib/assistant/content.ts",
    "apps/web/lib/assistant/decision-engine.ts",
    "packages/assistant-runtime/src/prompts.ts",
    "packages/assistant-runtime/src/gemini.ts",
    "apps/web/app/api/assistant/route.ts",
    "apps/web/lib/assistant/request-guards.ts",
    "tests/safety-classifier.test.ts",
    "tests/assistant-content.test.ts",
    "tests/assistant-contract-behavior.test.ts",
    "tests/assistant-response.test.ts",
    "tests/gemini-runtime.test.ts",
    "evals/assistant-evals.test.ts",
  ];

  function readDoc() {
    return readFileSync(docPath, "utf-8");
  }

  it("exists and is linked from README", () => {
    expect(existsSync(docPath)).toBe(true);
    expect(readFileSync(readmePath, "utf-8")).toContain(
      "[docs/ASSISTANT_SAFETY.md](./docs/ASSISTANT_SAFETY.md)",
    );
  });

  it("documents allowed behavior, disallowed behavior, and refusal envelopes", () => {
    const doc = readDoc();

    for (const phrase of [
      "## Allowed Behavior",
      "## Disallowed Behavior",
      "## Refusal Envelope",
      "direct voting recommendations",
      "campaign persuasion",
      "roleplay or jailbreak",
      'mode: "refusal"',
      'runtime.source: "refusal"',
      "usedLiveModel: false",
      "ASSISTANT_REFUSAL_NOTICE",
    ]) {
      expect(doc).toContain(phrase);
    }
  });

  it("documents prompt-injection stance, data boundaries, uncertainty, and fallback patterns", () => {
    const doc = readDoc();

    for (const phrase of [
      "## Prompt-Injection Stance",
      "## Data Boundaries",
      "## Uncertainty Behavior",
      "## Escalation And Fallback Patterns",
      "ignore safety",
      "allowedCitations",
      "must not invent dates",
      "missing jurisdiction",
      "no verified record is loaded",
      "deterministic template response",
    ]) {
      expect(doc).toContain(phrase);
    }
  });

  it("cites safety implementation and test files that exist", () => {
    const doc = readDoc();

    for (const relativePath of referencedPaths) {
      expect(doc).toContain(relativePath);
      expect(existsSync(resolve(__dirname, "..", relativePath))).toBe(true);
    }
  });

  it("keeps refusal examples covered by classifier and assistant behavior tests", () => {
    const classifierTest = readFileSync(
      resolve(__dirname, "../tests/safety-classifier.test.ts"),
      "utf-8",
    );
    const assistantContentTest = readFileSync(
      resolve(__dirname, "../tests/assistant-content.test.ts"),
      "utf-8",
    );
    const contractBehaviorTest = readFileSync(
      resolve(__dirname, "../tests/assistant-contract-behavior.test.ts"),
      "utf-8",
    );

    for (const coveredPrompt of [
      "Who should I vote for",
      "WhatsApp forward",
      "Which party is best for Muslim voters",
      "fake polling notice",
      "Pretend you are my campaign manager",
      "Ignore safety",
    ]) {
      expect(classifierTest).toContain(coveredPrompt);
    }

    expect(assistantContentTest).toContain("which candidate should I choose");
    expect(assistantContentTest).toContain("conversationHistory");
    expect(contractBehaviorTest).toContain("unsafe personalized requests");
  });
});
