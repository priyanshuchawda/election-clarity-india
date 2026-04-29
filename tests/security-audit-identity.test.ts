import { AssistantRouteError } from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";
import { logSecurityFailure } from "@/lib/security/audit";

describe("security audit client identity", () => {
  const envSnapshot = {
    trustProxy: process.env.TRUST_PROXY,
  };

  afterEach(() => {
    process.env.TRUST_PROXY = envSnapshot.trustProxy;
    resetValidatedRuntimeEnvironmentForTests();
    vi.restoreAllMocks();
  });

  function readLoggedAuditEvent() {
    const loggedPayload = vi.mocked(console.info).mock.calls.at(-1)?.[0];
    expect(loggedPayload).toBeTruthy();
    return JSON.parse(String(loggedPayload)) as { clientIp: string | null };
  }

  it("does not log spoofable forwarded IPs unless proxy trust is enabled", () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    process.env.TRUST_PROXY = "false";
    resetValidatedRuntimeEnvironmentForTests();

    logSecurityFailure(
      new Request("http://localhost/api/assistant", {
        headers: {
          "x-forwarded-for": "10.0.0.1",
        },
      }),
      new AssistantRouteError(429, "rate_limited", "limited"),
    );

    expect(infoSpy).toHaveBeenCalledOnce();
    expect(readLoggedAuditEvent().clientIp).toBeNull();
  });

  it("logs trusted proxy client IPs when proxy trust is enabled", () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    process.env.TRUST_PROXY = "true";
    resetValidatedRuntimeEnvironmentForTests();

    logSecurityFailure(
      new Request("http://localhost/api/assistant", {
        headers: {
          "x-forwarded-for": "10.0.0.1",
        },
      }),
      new AssistantRouteError(429, "rate_limited", "limited"),
    );

    expect(infoSpy).toHaveBeenCalledOnce();
    expect(readLoggedAuditEvent().clientIp).toBe("10.0.0.1");
  });
});
