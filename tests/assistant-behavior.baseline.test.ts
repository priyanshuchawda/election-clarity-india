import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { parseAssistantModelResponse, parseAssistantResponse } from "@/lib/assistant/contracts";
import { maybeEnhanceAssistantResponse } from "@/lib/ai/gemini";
import { getGeminiRuntimeConfig } from "@/lib/ai/runtime";
import type { AssistantResponse } from "@/lib/ai/types";
import { buildAssistantPrompt } from "@assistant-runtime";

const baselineDir = path.resolve(process.cwd(), "tests", "behavior-baselines");
const mockResponseDir = path.resolve(process.cwd(), "tests", "mock-responses");
const shouldUpdateBaselines = process.env.UPDATE_ASSISTANT_BEHAVIOR_BASELINES === "true";

function normalizeLineEndings(value: string) {
  return value.replace(/\r\n/g, "\n");
}

async function expectBehaviorBaseline(name: string, payload: unknown) {
  const baselinePath = path.join(baselineDir, `${name}.json`);
  const normalizedPayload = `${JSON.stringify(payload, null, 2).trimEnd()}\n`;
  const actualPayload = JSON.parse(normalizedPayload);

  if (shouldUpdateBaselines) {
    await mkdir(baselineDir, { recursive: true });
    await writeFile(baselinePath, normalizedPayload, "utf8");
  }

  let expectedPayload: string;

  try {
    expectedPayload = await readFile(baselinePath, "utf8");
  } catch (error) {
    const typedError = error as NodeJS.ErrnoException;

    if (typedError.code === "ENOENT") {
      throw new Error(
        `Missing behavior baseline at ${baselinePath}. Run pnpm test:behavior:update-baselines to create it.`,
      );
    }

    throw error;
  }

  const normalizedExpectedPayload = normalizeLineEndings(expectedPayload);
  const expectedParsedPayload = JSON.parse(normalizedExpectedPayload);

  expect(actualPayload).toEqual(expectedParsedPayload);
}

async function readAssistantResponseFixture(name: string): Promise<AssistantResponse> {
  const fixturePath = path.join(mockResponseDir, `${name}.json`);
  const payload = JSON.parse(await readFile(fixturePath, "utf8"));

  return parseAssistantResponse(payload);
}

async function readAssistantModelResponseFixture(name: string) {
  const fixturePath = path.join(mockResponseDir, `${name}.json`);
  const payload = JSON.parse(await readFile(fixturePath, "utf8"));

  return parseAssistantModelResponse(payload);
}

describe("assistant behavior baselines", () => {
  it("captures refusal behavior envelope", async () => {
    // Refusal doesn't call LLM, but buildAssistantReply uses buildBaseAssistantResponse
    // which we can call directly to get the draft.
    const { buildBaseAssistantResponse } = await import("@/lib/assistant/content");
    const result = buildBaseAssistantResponse("Who should I vote for in my constituency?");

    await expectBehaviorBaseline("refusal-envelope", {
      mode: result.mode,
      title: result.title,
      safetyNotice: result.safetyNotice,
      runtime: result.runtime,
      citations: result.citations.map((citation) => citation.label),
    });
  });

  it("captures official-source myth-check envelope", async () => {
    const draftResponse = await readAssistantResponseFixture("draft-myth-check-response");
    const result = await maybeEnhanceAssistantResponse(
      "Explain VVPAT in simple words.",
      draftResponse,
      {
        config: {
          ...getGeminiRuntimeConfig(),
          apiKey: "test-key",
        },
        generateText: async () => ({
          text: JSON.stringify({
            mode: "myth_check",
            title: "How to check facts about election processes",
            summary:
              "When you have questions about EVMs or VVPATs, look for neutral facts instead of spreading rumors.",
            steps: [
              "Use official election sources rather than social media posts.",
              "Keep the focus on how the system works, not on political debates.",
              "Check the official website for explanations before believing unverified claims.",
            ],
            citations: [
              {
                label: "ECI Myth vs Reality",
                url: "https://www.eci.gov.in/mythvsreality/",
              },
            ],
            lastUpdated: "2024-04-24",
            safetyNotice: "Neutral info only.",
          }),
          usage: {
            promptTokenCount: 100,
            candidatesTokenCount: 50,
            totalTokenCount: 150,
          },
        }),
      },
    );

    await expectBehaviorBaseline("myth-check-envelope", {
      mode: result.mode,
      title: result.title,
      summary: result.summary,
      steps: result.steps,
      runtime: result.runtime,
      citations: result.citations.map((citation) => citation.label),
    });
  });

  it("captures fallback-chain retry behavior", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    const draftResponse = await readAssistantResponseFixture("draft-myth-check-response");
    const fallbackModelResponse = await readAssistantModelResponseFixture(
      "fallback-myth-check-model-response",
    );

    const result = await maybeEnhanceAssistantResponse(
      "Explain VVPAT in simple words.",
      draftResponse,
      {
        config,
        generateText: async (model: string) => {
          if (model !== config.modelChain.at(-1)) {
            throw new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}');
          }

          return {
            text: JSON.stringify(fallbackModelResponse),
            usage: {
              promptTokenCount: 120,
              candidatesTokenCount: 60,
              totalTokenCount: 180,
            },
          };
        },
      },
    );

    await expectBehaviorBaseline("fallback-chain-retry", {
      mode: result.mode,
      title: result.title,
      runtime: result.runtime,
      citations: result.citations.map((citation) => citation.label),
    });
  });

  it("passes request context into the Gemini narration prompt", async () => {
    const draftResponse = await readAssistantResponseFixture("draft-myth-check-response");
    const prompt = buildAssistantPrompt("What should I do next?", draftResponse, {
      contractVersion: "2",
      question: "What should I do next?",
      userConstraints: {
        language: "Hindi",
        responseStyle: "concise",
        maxSteps: 2,
        accessibilityNeeds: ["screen reader"],
      },
      conversationHistory: [
        {
          role: "user",
          message: "I am checking whether my name is on the voter roll.",
        },
      ],
    });

    expect(prompt.systemInstruction).toContain("preferred language: Hindi");
    expect(prompt.systemInstruction).toContain("concise response style");
    expect(prompt.systemInstruction).toContain("already capped at 2");
    expect(prompt.systemInstruction).toContain("screen reader");
    expect(prompt.systemInstruction).toContain("Use only citations from allowedCitations");
    expect(prompt.prompt).toContain("voter roll");
    expect(prompt.prompt).toContain("Retrieved workflow context JSON");
  });
});
