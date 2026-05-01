import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("API docs", () => {
  const apiDocPath = resolve(__dirname, "../docs/api.md");
  const readmePath = resolve(__dirname, "../README.md");

  function readApiDoc() {
    return readFileSync(apiDocPath, "utf-8");
  }

  function readReadme() {
    return readFileSync(readmePath, "utf-8");
  }

  it("should exist under docs", () => {
    expect(existsSync(apiDocPath)).toBe(true);
  });

  it("should document the public endpoints and assistant request contract", () => {
    const apiDoc = readApiDoc();

    expect(apiDoc).toContain("## `GET /api/health`");
    expect(apiDoc).toContain("## `POST /api/assistant`");
    expect(apiDoc).toContain("`POST` | `/api/translate`");
    expect(apiDoc).toContain("`POST` | `/api/semantic-search`");
    expect(apiDoc).toContain("## `GET /api/operator/session`");
    expect(apiDoc).toContain('"question": "Explain VVPAT in simple words."');
    expect(apiDoc).toContain('"contractVersion": "2"');
    expect(apiDoc).toContain('"timelineContext"');
    expect(apiDoc).toContain('"userConstraints"');
    expect(apiDoc).toContain('"conversationHistory"');
    expect(apiDoc).toContain("4096");
    expect(apiDoc).toContain("30");
    expect(apiDoc).toContain("60");
    expect(apiDoc).toContain("REDIS_REST_URL");
    expect(apiDoc).toContain("REDIS_REST_TOKEN");
    expect(apiDoc).toContain("REDIS_RATE_LIMIT_REQUIRED");
    expect(apiDoc).toContain("Production deployments fail closed by default");
    expect(apiDoc).toContain("REDIS_RATE_LIMIT_REQUIRED=false");
    expect(apiDoc).toContain("OPERATOR_RATE_LIMIT_MAX_REQUESTS");
    expect(apiDoc).toContain("OPERATOR_RATE_LIMIT_WINDOW_MS");
    expect(apiDoc).toContain("RateLimit-Limit");
    expect(apiDoc).toContain("Retry-After");
    expect(apiDoc).toContain("Public paid-Google API routes");
    expect(apiDoc).toContain("Firebase App Check verification");
    expect(apiDoc).toContain("sanitized public errors");
  });

  it("documents the current health response without stale runtime visibility fields", () => {
    const apiDoc = readApiDoc();

    expect(apiDoc).toContain('"status": "ok"');
    expect(apiDoc).not.toContain('"appEnv"');
    expect(apiDoc).not.toContain('"hasGeminiKey"');
    expect(apiDoc).not.toContain('"hasFirebaseWebConfig"');
  });

  it("should document the current assistant error codes", () => {
    const apiDoc = readApiDoc();

    for (const errorCode of [
      "invalid_request",
      "origin_forbidden",
      "payload_too_large",
      "rate_limited",
      "assistant_unavailable",
      "operator_auth_required",
      "invalid_operator_token",
      "operator_forbidden",
      "operator_auth_not_configured",
      "operator_auth_unavailable",
      "operator_auth_disabled",
      "operator_rate_limited",
      "rate_limit_unavailable",
    ]) {
      expect(apiDoc).toContain(errorCode);
    }
  });

  it("should be linked from the README docs section", () => {
    const readme = readReadme();

    expect(readme).toContain("[docs/api.md](./docs/api.md)");
  });
});
