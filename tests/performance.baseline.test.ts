import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { performance } from "node:perf_hooks";

import { buildBaseAssistantResponse } from "@/lib/assistant/content";
import { getOfficialElectionDataset } from "@/lib/election/source-service";
import { classifyGeminiFailure } from "@/lib/ai/runtime";

type PerfBaselineEntry = {
  iterations: number;
  maxDurationMs: number;
};

type PerfBaselines = Record<string, PerfBaselineEntry>;

const baselinePath = path.resolve(process.cwd(), "tests", "perf-baselines.json");
const updateBaselines = process.env.UPDATE_PERF_BASELINES === "true";
const perfJitterAllowanceMs = 120;

async function readBaselines(): Promise<PerfBaselines> {
  const raw = await readFile(baselinePath, "utf8");
  return JSON.parse(raw) as PerfBaselines;
}

async function updateBaseline(name: string, durationMs: number, iterations: number) {
  const baselines = await readBaselines();
  baselines[name] = {
    iterations,
    maxDurationMs: Math.ceil(durationMs),
  };

  await mkdir(path.dirname(baselinePath), { recursive: true });
  await writeFile(baselinePath, `${JSON.stringify(baselines, null, 2)}\n`, "utf8");
}

async function expectPerfBaseline(name: string, iterations: number, execute: () => void) {
  const baselines = await readBaselines();
  const baseline = baselines[name];

  if (!baseline) {
    throw new Error(`Missing perf baseline entry for ${name}`);
  }

  const startedAt = performance.now();
  for (let index = 0; index < iterations; index += 1) {
    execute();
  }
  const durationMs = performance.now() - startedAt;

  if (updateBaselines) {
    await updateBaseline(name, durationMs, iterations);
  }

  expect(durationMs).toBeLessThanOrEqual(baseline.maxDurationMs + perfJitterAllowanceMs);
}

describe("performance baselines", () => {
  it("keeps assistant content assembly under the baseline", async () => {
    await expectPerfBaseline("assistant-content-build", 2000, () => {
      buildBaseAssistantResponse("Explain VVPAT in simple words.");
    });
  });

  it("keeps official source dataset assembly under the baseline", async () => {
    await expectPerfBaseline("official-source-dataset", 3000, () => {
      getOfficialElectionDataset();
    });
  });

  it("keeps Gemini failure classification under the baseline", async () => {
    await expectPerfBaseline("gemini-failure-classification", 5000, () => {
      classifyGeminiFailure(new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}'));
    });
  });
});
