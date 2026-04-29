import {
  getOfficialElectionDataset,
  getOfficialResourceById,
  getStaleOfficialResources,
  normalizeOfficialResources,
  updateFreshnessRegistry,
} from "@/lib/election/source-service";

describe("official election dataset", () => {
  it("stores normalized official resource records with freshness metadata", () => {
    const officialElectionDataset = getOfficialElectionDataset();

    expect(officialElectionDataset.resources.length).toBeGreaterThan(3);

    for (const resource of officialElectionDataset.resources) {
      expect(resource.url).toMatch(
        /^https:\/\/(www\.)?(eci\.gov\.in|voters\.eci\.gov\.in|electoralsearch\.eci\.gov\.in|affidavit\.eci\.gov\.in)/,
      );
      expect(resource.lastCheckedAt).toBe("2026-04-21");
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

  it("can update selected resource freshness without mutating others", () => {
    const updatedRegistry = updateFreshnessRegistry(["eci-home"], "2026-05-01");
    const resources = normalizeOfficialResources(updatedRegistry);

    expect(resources.find((resource) => resource.id === "eci-home")?.lastCheckedAt).toBe(
      "2026-05-01",
    );
    expect(resources.find((resource) => resource.id === "voters-portal")?.lastCheckedAt).toBe(
      "2026-04-21",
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
});
