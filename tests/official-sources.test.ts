import {
  getOfficialElectionDataset,
  getOfficialResourceById,
  getStaleOfficialResources,
  normalizeOfficialResources,
  updateFreshnessRegistry,
} from "@/lib/election/source-service";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const scriptModule = () => import("../scripts/refresh-official-sources.mjs");

describe("official election dataset", () => {
  it("stores normalized official resource records with freshness metadata", () => {
    const officialElectionDataset = getOfficialElectionDataset();

    expect(officialElectionDataset.resources.length).toBeGreaterThan(3);

    for (const resource of officialElectionDataset.resources) {
      expect(resource.url).toMatch(/^https:\/\//);
      expect(resource.title).toBeTruthy();
      expect(resource.description.length).toBeGreaterThan(40);
      expect(resource.sourceLabel).toBeTruthy();
      expect(resource.lastCheckedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(["manual", "unreachable", "verified"]).toContain(resource.freshness.status);
      expect(resource.freshness.checkedUrl).toBe(resource.url);
      expect(resource.freshness.provenance).toBeTruthy();

      if (resource.freshness.status === "verified") {
        expect(resource.freshness.provenance).toBe("fetch:get");
        expect(resource.freshness.contentChecksum).toMatch(/^sha256:[a-f0-9]{64}$/);
        expect(resource.freshness.contentLength).toBeGreaterThan(0);
      }
    }
  });

  it("reuses the default official dataset instead of rebuilding static guidance", () => {
    expect(getOfficialElectionDataset()).toBe(getOfficialElectionDataset());
  });

  it("resolves source ids used by guide and candidate flows", () => {
    expect(getOfficialResourceById("candidate-affidavit")?.url).toBe(
      "https://affidavit.eci.gov.in/",
    );
    expect(getOfficialResourceById("myth-vs-reality")?.url).toBe(
      "https://www.eci.gov.in/mythvsreality/",
    );
  });

  it("covers national services, complaints, results, and state/local official surfaces", () => {
    const officialElectionDataset = getOfficialElectionDataset();
    const resourcesById = new Map(
      officialElectionDataset.resources.map((resource) => [resource.id, resource]),
    );

    for (const resourceId of [
      "voters-portal",
      "electoral-search",
      "candidate-affidavit",
      "myth-vs-reality",
      "eci-results",
      "cvigil",
      "ceo-delhi",
      "ceo-maharashtra",
      "ceo-karnataka",
      "ceo-tamil-nadu",
      "ceo-uttar-pradesh",
      "ceo-west-bengal",
      "ceo-kerala",
      "ceo-gujarat",
      "ceo-rajasthan",
      "maharashtra-sec",
    ]) {
      expect(resourcesById.get(resourceId)).toMatchObject({
        id: resourceId,
        title: expect.any(String),
        description: expect.stringMatching(/official/i),
        freshness: expect.objectContaining({
          status: expect.stringMatching(/^(manual|unreachable|verified)$/),
          provenance: expect.any(String),
        }),
      });
    }

    expect(resourcesById.get("eci-results")?.category).toBe("results");
    expect(resourcesById.get("cvigil")?.category).toBe("complaints");
    expect(resourcesById.get("ceo-delhi")?.category).toBe("state_ceo");
    expect(resourcesById.get("ceo-maharashtra")?.category).toBe("state_ceo");
    expect(resourcesById.get("maharashtra-sec")?.category).toBe("state_election_commission");
  });

  it("exposes official timeline records through the shared election dataset", () => {
    const officialElectionDataset = getOfficialElectionDataset();

    expect(officialElectionDataset.timelineRecords.length).toBeGreaterThan(5);
    expect(officialElectionDataset.domainModel.phases).toBe(
      officialElectionDataset.timelineRecords,
    );
    expect(officialElectionDataset.timelineRecords[0]).toMatchObject({
      electionId: "lok-sabha-2024",
      sourceLabel: "ECI Press Note 23, General Elections 2024",
      freshnessStatus: "verified",
    });
  });

  it("exposes a typed civic domain model from the shared election dataset", () => {
    const officialElectionDataset = getOfficialElectionDataset();

    expect(officialElectionDataset.domainModel).toMatchObject({
      schemaVersion: "civic-election-domain/v1",
      generatedAt: officialElectionDataset.lastCheckedAt,
    });
    expect(officialElectionDataset.domainModel.sources).toHaveLength(
      officialElectionDataset.resources.length,
    );
    expect(officialElectionDataset.domainModel.candidates.length).toBeGreaterThan(0);
    expect(officialElectionDataset.domainModel.deadlines.length).toBeGreaterThan(0);
  });

  it("can update selected resource freshness without mutating others", () => {
    const updatedRegistry = updateFreshnessRegistry(["eci-home"], "2026-05-01");
    const resources = normalizeOfficialResources(updatedRegistry);

    expect(resources.find((resource) => resource.id === "eci-home")?.lastCheckedAt).toBe(
      "2026-05-01",
    );
    expect(resources.find((resource) => resource.id === "eci-home")?.freshness.provenance).toBe(
      "manual-update",
    );
    expect(resources.find((resource) => resource.id === "voters-portal")?.lastCheckedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );
  });

  it("detects stale official resources", () => {
    const stale = getStaleOfficialResources({
      now: new Date("2026-06-30"),
      staleAfterDays: 30,
    });

    expect(stale.length).toBeGreaterThan(0);
    expect(stale.some((resource) => resource.id === "eci-home")).toBe(true);
  });

  it("surfaces unreachable official sources as freshness problems", () => {
    const stale = getStaleOfficialResources({
      now: new Date("2026-04-22"),
      registry: {
        defaultLastCheckedAt: "2026-04-21",
        staleAfterDays: 30,
        resources: {
          "eci-home": {
            lastCheckedAt: "2026-04-21",
            lastAttemptedAt: "2026-04-22",
            status: "unreachable",
            checkedUrl: "https://www.eci.gov.in/",
            provenance: "fetch:get",
            error: "HTTP 503",
          },
        },
      },
    });

    expect(stale.map((resource) => resource.id)).toContain("eci-home");
  });

  it("refresh script verifies content and records auditable provenance", async () => {
    const { refreshOfficialSourceRegistry } = await scriptModule();
    const refreshedRegistry = await refreshOfficialSourceRegistry(
      {
        defaultLastCheckedAt: "2026-04-21",
        staleAfterDays: 30,
        resources: {
          "eci-home": {
            lastCheckedAt: "2026-04-21",
            lastAttemptedAt: "2026-04-21",
            status: "manual",
            checkedUrl: "https://www.eci.gov.in/",
            provenance: "legacy-date-only-registry",
          },
        },
      },
      ["eci-home"],
      {
        now: new Date("2026-05-01T12:00:00Z"),
        fetchImpl: async () =>
          new Response("official source content", {
            status: 200,
          }),
      },
    );

    const evidence = refreshedRegistry.resources["eci-home"];

    expect(evidence).toMatchObject({
      lastCheckedAt: "2026-05-01",
      lastAttemptedAt: "2026-05-01",
      status: "verified",
      statusCode: 200,
      checkedUrl: "https://www.eci.gov.in/",
      contentLength: "official source content".length,
      provenance: "fetch:get",
      error: null,
    });
    expect(evidence.contentChecksum).toMatch(/^sha256:[a-f0-9]{64}$/);
  });

  it("refresh script reports stale and unverified source evidence", async () => {
    const { findFreshnessProblems } = await scriptModule();
    const problems = findFreshnessProblems(
      {
        defaultLastCheckedAt: "2026-04-21",
        staleAfterDays: 7,
        resources: {
          "eci-home": {
            lastCheckedAt: "2026-04-21",
            lastAttemptedAt: "2026-04-22",
            status: "unreachable",
            checkedUrl: "https://www.eci.gov.in/",
            provenance: "fetch:get",
            error: "HTTP 503",
          },
        },
      },
      { now: new Date("2026-05-01T12:00:00Z") },
    );

    expect(problems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ resourceId: "eci-home", reason: "source_not_verified" }),
        expect.objectContaining({ resourceId: "eci-home", reason: "source_stale" }),
      ]),
    );
  });

  it("adds a scheduled source freshness workflow", () => {
    const workflow = readFileSync(
      resolve(__dirname, "../.github/workflows/source-freshness.yml"),
      "utf8",
    );

    expect(workflow).toContain("schedule:");
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toContain("pnpm sources:check");
  });
});
