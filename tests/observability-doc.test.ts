import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "..");
const observabilityDoc = readFileSync(resolve(root, "docs/observability.md"), "utf8");
const runbookDoc = readFileSync(resolve(root, "docs/operations-runbook.md"), "utf8");
const securityTelemetryDoc = readFileSync(resolve(root, "docs/security-telemetry.md"), "utf8");
const monitoringSpec = JSON.parse(
  readFileSync(resolve(root, "ops/cloud-monitoring/observability-spec.json"), "utf8"),
) as {
  dashboards: Array<{
    id: string;
    widgets: Array<Record<string, unknown>>;
  }>;
  alerts: Array<{
    id: string;
    loggingQuery?: string;
    metric?: string;
    threshold: string;
    triageRunbookAnchor: string;
  }>;
};

describe("production observability documentation", () => {
  it("defines reproducible dashboards for assistant, security, latency, and cost signals", () => {
    expect(monitoringSpec.dashboards.map((dashboard) => dashboard.id)).toEqual(
      expect.arrayContaining(["assistant-runtime-slo", "security-abuse-slo", "latency-cost-slo"]),
    );

    const serializedSpec = JSON.stringify(monitoringSpec);

    for (const requiredSignal of [
      "assistant_request",
      "runtimeSource",
      "safety_refusal",
      "app_check_failure",
      "denied_origin",
      "limiter_block",
      "rate_limit_health",
      "run.googleapis.com/request_latencies",
      "totalCostUSD",
    ]) {
      expect(serializedSpec).toContain(requiredSignal);
    }
  });

  it("defines alert thresholds and runbook anchors for critical signals", () => {
    const alertById = new Map(monitoringSpec.alerts.map((alert) => [alert.id, alert]));

    expect(Array.from(alertById.keys())).toEqual(
      expect.arrayContaining([
        "assistant-latency-p95",
        "assistant-fallback-rate",
        "assistant-cost-anomaly",
        "rate-limit-unavailable",
        "app-check-failure-spike",
        "denied-origin-spike",
        "rate-limit-block-spike",
      ]),
    );

    expect(alertById.get("assistant-latency-p95")?.threshold).toContain("2500 ms");
    expect(alertById.get("assistant-fallback-rate")?.threshold).toContain("10%");
    expect(alertById.get("rate-limit-unavailable")?.threshold).toContain(">= 1 event");

    for (const alert of monitoringSpec.alerts) {
      expect(runbookDoc).toContain(alert.triageRunbookAnchor);
    }
  });

  it("points operators to exact dashboard IDs, queries, and request correlation", () => {
    expect(observabilityDoc).toContain("ops/cloud-monitoring/observability-spec.json");
    expect(observabilityDoc).toContain("gcloud logging metrics create");
    expect(observabilityDoc).toContain('jsonPayload.type="assistant_request"');
    expect(observabilityDoc).toContain('jsonPayload.requestId="<x-request-id>"');
    expect(runbookDoc).toContain("assistant-runtime-slo");
    expect(runbookDoc).toContain("security-abuse-slo");
    expect(runbookDoc).toContain("latency-cost-slo");
    expect(securityTelemetryDoc).toContain("requestId");
  });
});
