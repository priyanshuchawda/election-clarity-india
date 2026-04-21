import {
  getOfficialResourceById,
  officialElectionDataset,
} from "@/lib/election/official-sources";

describe("official election dataset", () => {
  it("stores normalized official resource records with freshness metadata", () => {
    expect(officialElectionDataset.resources.length).toBeGreaterThan(3);

    for (const resource of officialElectionDataset.resources) {
      expect(resource.url).toMatch(/^https:\/\/(www\.)?(eci\.gov\.in|voters\.eci\.gov\.in|electoralsearch\.eci\.gov\.in|affidavit\.eci\.gov\.in)/);
      expect(resource.lastCheckedAt).toBe("2026-04-21");
    }
  });

  it("resolves source ids used by guide and candidate flows", () => {
    expect(getOfficialResourceById("candidate-affidavit")?.url).toBe(
      "https://affidavit.eci.gov.in/",
    );
    expect(getOfficialResourceById("myth-vs-reality")?.url).toBe(
      "https://www.eci.gov.in/mythvsreality/",
    );
  });
});

