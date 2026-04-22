import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { parseAssistantModelResponse, parseAssistantResponse } from "@/lib/assistant/contracts";
import { maybeEnhanceAssistantResponse } from "@/lib/ai/gemini";
import { buildAssistantReply } from "@/lib/ai/assistant";
import { getGeminiRuntimeConfig } from "@/lib/ai/runtime";
import type { AssistantResponse } from "@/lib/ai/types";

const baselineDir = path.resolve(process.cwd(), "tests", "behavior-baselines");
const mockResponseDir = path.resolve(process.cwd(), "tests", "mock-responses");
const shouldUpdateBaselines = process.env.UPDATE_ASSISTANT_BEHAVIOR_BASELINES === "true";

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
    const result = await buildAssistantReply("Who should I vote for in my constituency?");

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
          if (model === config.primaryModel) {
            throw new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}');
          }

          return JSON.stringify(fallbackModelResponse);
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
