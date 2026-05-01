import {
  createGeminiModelAvailabilityService,
  isTerminalGeminiModelError,
} from "@assistant-runtime/gemini-model-availability";
import {
  getGeminiErrorStatus,
  getGeminiRetryAfterMs,
  isRetryableGeminiTransportError,
  retryGeminiCall,
} from "@assistant-runtime/gemini-retry";

describe("assistant runtime resilience utilities", () => {
  it("reads Gemini statuses from supported provider error shapes", () => {
    expect(getGeminiErrorStatus({ status: 429 })).toBe(429);
    expect(getGeminiErrorStatus({ statusCode: 503 })).toBe(503);
    expect(getGeminiErrorStatus({ status: "503" })).toBeNull();
    expect(getGeminiErrorStatus(null)).toBeNull();
  });

  it("extracts retry-after delays from numeric, date, header, and direct fields", () => {
    const future = new Date(Date.now() + 15_000).toUTCString();

    expect(getGeminiRetryAfterMs({ retryAfterMs: 1_250 })).toBe(1_250);
    expect(getGeminiRetryAfterMs({ retryAfter: "2" })).toBe(2_000);
    expect(getGeminiRetryAfterMs({ retryAfter: future })).toBeGreaterThan(0);
    expect(
      getGeminiRetryAfterMs({
        headers: {
          get: (name: string) => (name === "retry-after" ? "3" : null),
        },
      }),
    ).toBe(3_000);
    expect(getGeminiRetryAfterMs({ headers: { "retry-after": "4" } })).toBe(4_000);
    expect(getGeminiRetryAfterMs({ retryAfter: "not-a-date" })).toBeNull();
    expect(getGeminiRetryAfterMs({ headers: {} })).toBeNull();
    expect(getGeminiRetryAfterMs(null)).toBeNull();
  });

  it("classifies retryable transport failures without treating validation errors as retryable", () => {
    expect(isRetryableGeminiTransportError({ status: 429 })).toBe(true);
    expect(isRetryableGeminiTransportError({ statusCode: 504 })).toBe(true);
    expect(isRetryableGeminiTransportError({ status: 400 })).toBe(false);
    expect(isRetryableGeminiTransportError({ code: "ECONNRESET" })).toBe(true);
    expect(isRetryableGeminiTransportError({ cause: { code: "ETIMEDOUT" } })).toBe(true);
    expect(isRetryableGeminiTransportError(new Error("socket hang up"))).toBe(true);
    expect(isRetryableGeminiTransportError(new Error("incomplete json response"))).toBe(true);
    expect(isRetryableGeminiTransportError(new Error("schema validation failed"))).toBe(false);
  });

  it("retries retryable Gemini calls with deterministic backoff and stops on success", async () => {
    const delays: number[] = [];
    const retryEvents: Array<{ attempt: number; message: string; delayMs: number }> = [];
    let attempts = 0;

    const result = await retryGeminiCall(
      async () => {
        attempts += 1;

        if (attempts === 1) {
          throw { status: 503, retryAfterMs: 750 };
        }

        if (attempts === 2) {
          throw Object.assign(new Error("fetch failed"), { code: "ECONNRESET" });
        }

        return "ok";
      },
      {
        initialDelayMs: 100,
        jitterRatio: 0,
        maxAttempts: 4,
        onRetry: (attempt, error, delayMs) => {
          retryEvents.push({
            attempt,
            message: error instanceof Error ? error.message : "provider-error",
            delayMs,
          });
        },
        sleep: async (delayMs) => {
          delays.push(delayMs);
        },
      },
    );

    expect(result).toBe("ok");
    expect(attempts).toBe(3);
    expect(delays).toEqual([750, 200]);
    expect(retryEvents).toEqual([
      { attempt: 1, message: "provider-error", delayMs: 750 },
      { attempt: 2, message: "fetch failed", delayMs: 200 },
    ]);
  });

  it("does not retry non-retryable Gemini errors", async () => {
    let attempts = 0;

    await expect(
      retryGeminiCall(
        async () => {
          attempts += 1;
          throw { status: 400 };
        },
        {
          sleep: async () => undefined,
        },
      ),
    ).rejects.toMatchObject({ status: 400 });

    expect(attempts).toBe(1);
  });

  it("marks terminal, cooldown, and sticky model states for fallback selection", () => {
    let now = 1_000;
    const availability = createGeminiModelAvailabilityService({
      cooldownMs: 500,
      now: () => now,
    });

    availability.markModelFailure("primary", new Error("model not found"));
    expect(availability.getModelHealth("primary")).toMatchObject({
      status: "terminal",
      reason: "model not found",
    });
    expect(availability.selectFirstAvailableModel(["primary", "fallback"])).toBe("fallback");

    availability.markModelFailure("fallback", { status: 503 });
    expect(availability.getModelHealth("fallback")).toMatchObject({
      status: "cooldown",
      cooldownRemainingMs: 500,
    });
    expect(availability.selectFirstAvailableModel(["primary", "fallback"])).toBeUndefined();

    now = 1_600;
    expect(availability.getModelHealth("fallback")).toMatchObject({ status: "healthy" });
    expect(availability.selectFirstAvailableModel(["primary", "fallback"])).toBe("fallback");

    availability.markModelFailure("fallback", new Error("needs one sticky retry"), {
      transition: "sticky_retry",
    });
    expect(availability.selectFirstAvailableModel(["fallback"])).toBe("fallback");
    availability.consumeStickyAttempt("fallback");
    expect(availability.getModelHealth("fallback")).toMatchObject({
      status: "sticky_retry",
      stickyAttemptConsumed: true,
    });
    expect(availability.selectFirstAvailableModel(["fallback"])).toBeUndefined();

    availability.resetTurn();
    expect(availability.selectFirstAvailableModel(["fallback"])).toBe("fallback");

    availability.markModelSuccess("fallback");
    expect(availability.getModelHealth("fallback")).toMatchObject({ status: "healthy" });
  });

  it("supports retry-after cooldowns, attempted-model skipping, custom transitions, and reset", () => {
    let now = 10_000;
    const availability = createGeminiModelAvailabilityService({
      cooldownMs: 1_000,
      isTerminalModelError: () => false,
      isTransientModelError: () => true,
      now: () => now,
    });

    availability.markModelFailure(
      "primary",
      Object.assign(new Error("quota"), { retryAfterMs: 5_000 }),
    );
    expect(availability.getModelHealth("primary")).toMatchObject({
      status: "cooldown",
      cooldownRemainingMs: 5_000,
      reason: "quota",
    });
    expect(
      availability.selectFirstAvailableModel(["primary", "fallback"], {
        attemptedModels: new Set(["fallback"]),
      }),
    ).toBeUndefined();

    now = 16_000;
    expect(availability.selectFirstAvailableModel(["primary"])).toBe("primary");

    availability.markModelFailure("primary", new Error("unknown"), { transition: "healthy" });
    expect(availability.getModelHealth("primary")).toMatchObject({ status: "healthy" });

    availability.markModelFailure("primary", new Error("manual terminal"), {
      transition: "terminal",
    });
    availability.reset();
    expect(availability.selectFirstAvailableModel(["primary"])).toBe("primary");
  });

  it("recognizes terminal model errors from statuses and provider messages", () => {
    expect(isTerminalGeminiModelError({ status: 404 })).toBe(true);
    expect(isTerminalGeminiModelError(new Error("model does not exist"))).toBe(true);
    expect(isTerminalGeminiModelError(new Error("temporarily unavailable"))).toBe(false);
    expect(isTerminalGeminiModelError("not an error")).toBe(false);
  });
});
