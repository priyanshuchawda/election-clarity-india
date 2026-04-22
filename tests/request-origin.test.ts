import { assertAllowedOrigin } from "@/lib/security/request-origin";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("request origin checks", () => {
  const envSnapshot = process.env.ALLOWED_ORIGINS;

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = envSnapshot;
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("allows requests without an origin header", () => {
    const request = new Request("https://example.com/api/assistant", {
      method: "POST",
    });

    expect(() => assertAllowedOrigin(request)).not.toThrow();
  });

  it("allows same-origin requests", () => {
    const request = new Request("https://example.com/api/assistant", {
      method: "POST",
      headers: {
        origin: "https://example.com",
      },
    });

    expect(() => assertAllowedOrigin(request)).not.toThrow();
  });

  it("allows configured cross-origin callers", () => {
    process.env.ALLOWED_ORIGINS = "https://allowed.example";

    const request = new Request("https://example.com/api/assistant", {
      method: "POST",
      headers: {
        origin: "https://allowed.example",
      },
    });

    expect(() => assertAllowedOrigin(request)).not.toThrow();
  });

  it("allows forwarded same-origin requests behind a proxy", () => {
    const request = new Request("http://internal-service/api/assistant", {
      method: "POST",
      headers: {
        origin: "https://edge.example.com",
        "x-forwarded-host": "edge.example.com",
        "x-forwarded-proto": "https",
      },
    });

    expect(() => assertAllowedOrigin(request)).not.toThrow();
  });

  it("rejects unexpected origins", () => {
    process.env.ALLOWED_ORIGINS = "https://allowed.example";

    const request = new Request("https://example.com/api/assistant", {
      method: "POST",
      headers: {
        origin: "https://evil.example",
      },
    });

    expect(() => assertAllowedOrigin(request)).toThrow(/not allowed/i);
  });
});
