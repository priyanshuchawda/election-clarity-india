import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { parseAssistantModelResponse, parseAssistantResponse } from "@/lib/assistant/contracts";

describe("assistant mock response files", () => {
  it("keeps the full draft fixture schema-valid", () => {
    const payload = JSON.parse(
      readFileSync(resolve(__dirname, "./mock-responses/draft-myth-check-response.json"), "utf8"),
    );

    const parsed = parseAssistantResponse(payload);

    expect(parsed.runtime.source).toBe("template");
    expect(parsed.mode).toBe("myth_check");
  });

  it("keeps the fallback model fixture schema-valid", () => {
    const payload = JSON.parse(
      readFileSync(
        resolve(__dirname, "./mock-responses/fallback-myth-check-model-response.json"),
        "utf8",
      ),
    );

    const parsed = parseAssistantModelResponse(payload);

    expect(parsed.mode).toBe("myth_check");
    expect(parsed.citations[0]?.label).toBe("ECI Myth vs Reality");
  });
});
