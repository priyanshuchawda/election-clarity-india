import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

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

function measureCpuDurationMs(execute: () => void, iterations: number) {
  const startedAt = process.cpuUsage();

  for (let index = 0; index < iterations; index += 1) {
    execute();
  }

  const elapsed = process.cpuUsage(startedAt);
  return (elapsed.user + elapsed.system) / 1000;
}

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

async function expectPerfBaseline(name: string, execute: () => void) {
  const baselines = await readBaselines();
  const baseline = baselines[name];

  if (!baseline) {
    throw new Error(`Missing perf baseline entry for ${name}`);
  }

  const durationMs = measureCpuDurationMs(execute, baseline.iterations);

  if (updateBaselines) {
    await updateBaseline(name, durationMs, baseline.iterations);
  }

  expect(durationMs).toBeLessThanOrEqual(baseline.maxDurationMs + perfJitterAllowanceMs);
}

describe("performance baselines", () => {
  it("keeps assistant content assembly under the baseline", async () => {
    await expectPerfBaseline("assistant-content-build", () => {
      buildBaseAssistantResponse("Explain VVPAT in simple words.");
    });
  });

  it("keeps official source dataset assembly under the baseline", async () => {
    await expectPerfBaseline("official-source-dataset", () => {
      getOfficialElectionDataset();
    });
  });

  it("keeps Gemini failure classification under the baseline", async () => {
    await expectPerfBaseline("gemini-failure-classification", () => {
      classifyGeminiFailure(new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}'));
    });
  });
});
