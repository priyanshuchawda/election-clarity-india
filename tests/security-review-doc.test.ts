import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("security review doc", () => {
  function readSecurityReview() {
    return readFileSync(resolve(__dirname, "../docs/security-review.md"), "utf-8");
  }

  it("documents implemented fixes rather than only high-level posture", () => {
    const securityReview = readSecurityReview();

    expect(securityReview).toContain("## Implemented fixes");
    expect(securityReview).toContain("### Secret and runtime configuration controls");
    expect(securityReview).toContain("### Assistant request hardening");
    expect(securityReview).toContain("### Response and telemetry controls");
  });

  it("captures the shipped request guard details", () => {
    const securityReview = readSecurityReview();

    expect(securityReview).toContain("4096");
    expect(securityReview).toContain("413");
    expect(securityReview).toContain("429");
    expect(securityReview).toContain("Redis-compatible distributed rate limiting");
    expect(securityReview).toContain("ALLOWED_ORIGINS");
    expect(securityReview).toContain("no-store");
    expect(securityReview).toContain("nosniff");
  });

  it("documents verification evidence and residual risks", () => {
    const securityReview = readSecurityReview();

    expect(securityReview).toContain("## Verification evidence");
    expect(securityReview).toContain("request-origin tests");
    expect(securityReview).toContain("assistant request guard tests");
    expect(securityReview).toContain("## Current residual risks");
    expect(securityReview).toContain("rate_limit_unavailable");
  });
});
