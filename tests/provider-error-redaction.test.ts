import {
  formatProviderErrorForLog,
  redactProviderError,
  redactSensitiveString,
} from "@shared/provider-error-redaction";

describe("provider error redaction", () => {
  const envSnapshot = {
    nodeEnv: process.env.NODE_ENV,
  };

  afterEach(() => {
    process.env.NODE_ENV = envSnapshot.nodeEnv;
  });

  it("redacts API keys in strings", () => {
    const result = redactSensitiveString(
      "provider failed for key=AIzaSyDUMMYDUMMYDUMMYDUMMYDUMMY123456",
    );

    expect(result).toContain("key=[REDACTED]");
    expect(result).not.toContain("AIzaSyDUMMY");
  });

  it("redacts Authorization bearer tokens", () => {
    const result = redactSensitiveString("Authorization: Bearer abcdefghijklmnopqrstuvwxyz123456");

    expect(result).toBe("Authorization: Bearer [REDACTED]");
  });

  it("redacts URLs containing key parameters", () => {
    const result = redactSensitiveString(
      "https://translation.googleapis.com/language/translate/v2?key=secret-key&target=hi",
    );

    expect(result).toContain("key=[REDACTED]");
    expect(result).not.toContain("secret-key");
    expect(result).toContain("target=hi");
  });

  it("omits stack traces in production logs", () => {
    process.env.NODE_ENV = "production";
    const error = new Error("Provider failed");
    error.stack = "Error: Provider failed\n at secret stack";

    const result = redactProviderError(error, {
      provider: "gemini",
      operation: "generateContent",
    });

    expect(result.stack).toBeUndefined();
    expect(result).toMatchObject({
      provider: "gemini",
      operation: "generateContent",
      message: "Provider failed",
    });
  });

  it("redacts nested token fields", () => {
    const result = redactProviderError(
      {
        message: "request failed",
        response: {
          status: 403,
          data: {
            access_token: "access-secret",
            refreshToken: "refresh-secret",
            nested: {
              apiKey: "api-secret",
            },
          },
        },
      },
      {
        provider: "translation",
        operation: "translateText",
      },
    );

    expect(result.statusCode).toBe(403);
    expect(JSON.stringify(result)).not.toContain("access-secret");
    expect(JSON.stringify(result)).not.toContain("refresh-secret");
    expect(JSON.stringify(result)).not.toContain("api-secret");
    expect(JSON.stringify(result)).toContain("[REDACTED]");
  });

  it("redacts sensitive provider headers and truncates long payloads", () => {
    const longPayload = "x".repeat(800);
    const result = formatProviderErrorForLog(
      {
        message: "provider payload failed",
        headers: {
          Authorization: "Bearer sensitive-provider-token",
          "x-goog-request-id": "safe-request-id",
        },
        payload: longPayload,
      },
      {
        provider: "gemini_embeddings",
        operation: "embedContent",
      },
    );
    const serialized = JSON.stringify(result);

    expect(serialized).not.toContain("sensitive-provider-token");
    expect(serialized).not.toContain(longPayload);
    expect(serialized).toContain("safe-request-id");
    expect(serialized).toContain("truncated");
  });
});
