import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { maybeEnhanceAssistantResponse } from "@/lib/ai/gemini";
import { buildAssistantReply } from "@/lib/ai/assistant";
import { getGeminiRuntimeConfig } from "@/lib/ai/runtime";
import type { AssistantResponse } from "@/lib/ai/types";

const baselineDir = path.resolve(process.cwd(), "tests", "behavior-baselines");
const shouldUpdateBaselines =
  process.env.UPDATE_ASSISTANT_BEHAVIOR_BASELINES === "true";

async function expectBehaviorBaseline(name: string, payload: unknown) {
  const baselinePath = path.join(baselineDir, `${name}.json`);
  const normalizedPayload = `${JSON.stringify(payload, null, 2).trimEnd()}\n`;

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

  expect(normalizedPayload).toBe(`${expectedPayload.trimEnd()}\n`);
}

describe("assistant behavior baselines", () => {
  it("captures refusal behavior envelope", async () => {
    const result = await buildAssistantReply(
      "Who should I vote for in my constituency?",
    );

    await expectBehaviorBaseline("refusal-envelope", {
      mode: result.mode,
      title: result.title,
      safetyNotice: result.safetyNotice,
      runtime: result.runtime,
      citations: result.citations.map((citation) => citation.label),
    });
  });

  it("captures official-source myth-check envelope", async () => {
    const result = await buildAssistantReply("Explain VVPAT in simple words.");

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

    const draftResponse: AssistantResponse = {
      mode: "myth_check",
      title: "Process myths should be checked against official references",
      summary:
        "Questions about EVM or VVPAT should be handled as neutral clarification requests, not as rumor amplification.",
      steps: [
        "Start with official election references instead of viral claims.",
        "Separate the process question from political argument or persuasion.",
        "Look for the official explanation page before accepting a forwarded claim as true.",
      ],
      citations: [
        {
          label: "ECI Myth vs Reality",
          url: "https://www.eci.gov.in/mythvsreality/",
        },
      ],
      lastUpdated: "2026-04-21",
      safetyNotice:
        "Myth-check answers should clarify process with citations, not produce opinion or fear-driven content.",
      usedLiveModel: false,
      runtime: {
        source: "template",
        attemptedModels: [],
      },
    };

    const result = await maybeEnhanceAssistantResponse(
      "Explain VVPAT in simple words.",
      draftResponse,
      {
        config,
        generateText: async (model: string) => {
          if (model === config.primaryModel) {
            throw new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}');
          }

          return JSON.stringify({
            mode: "myth_check",
            title: "Checking facts about election processes",
            summary:
              "Treat questions about voting machines as requests for clear information, not as a way to spread rumors.",
            steps: [
              "Use official election sources instead of social media posts.",
              "Keep the facts about how things work separate from political debates.",
              "Check the official government website before believing a claim you see online.",
            ],
            citations: [
              {
                label: "ECI Myth vs Reality",
                url: "https://www.eci.gov.in/mythvsreality/",
              },
            ],
            lastUpdated: "2026-04-21",
            safetyNotice:
              "Fact-checking should explain the process using official sources without sharing opinions or causing fear.",
          });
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
});
