import {
  officialTimelineRecords,
  resolveOfficialTimelineRecords,
  type OfficialTimelineRecord,
} from "@/lib/election/timeline-records";

describe("official timeline records", () => {
  it("resolves the national schedule when no local jurisdiction is selected", () => {
    const resolution = resolveOfficialTimelineRecords({ electionId: "lok-sabha-2024" });

    expect(resolution.status).toBe("matched");
    expect(resolution.records.map((record) => record.phaseName)).toEqual(
      expect.arrayContaining(["Phase 1 polling", "Counting of votes"]),
    );
    expect(resolution.freshnessStatus).toBe("verified");
  });

  it("resolves state and constituency-specific timeline records", () => {
    const resolution = resolveOfficialTimelineRecords({
      electionId: "lok-sabha-2024",
      stateOrUt: "Uttar Pradesh",
      constituency: "Varanasi",
    });

    expect(resolution.status).toBe("matched");
    expect(resolution.records.map((record) => record.id)).toEqual([
      "ge-2024-up-varanasi-poll",
      "ge-2024-up-varanasi-results",
    ]);
    expect(resolution.records[0]?.sourceUrl).toMatch(/^https:\/\/elections24\.eci\.gov\.in/);
  });

  it("degrades when a constituency is provided without state context", () => {
    const resolution = resolveOfficialTimelineRecords({
      electionId: "lok-sabha-2024",
      constituency: "Varanasi",
    });

    expect(resolution.status).toBe("missing_jurisdiction");
    expect(resolution.records).toEqual([]);
    expect(resolution.message).toContain("state or UT");
  });

  it("returns a no-data state without inventing local dates", () => {
    const resolution = resolveOfficialTimelineRecords({
      electionId: "lok-sabha-2024",
      stateOrUt: "Goa",
    });

    expect(resolution.status).toBe("no_data");
    expect(resolution.records).toEqual([]);
    expect(resolution.fallbackRecords.length).toBeGreaterThan(0);
    expect(resolution.message).toContain("No verified timeline record is loaded for Goa");
  });

  it("surfaces stale source freshness in matched records", () => {
    const staleRecords: OfficialTimelineRecord[] = [
      {
        ...officialTimelineRecords[0],
        id: "test-stale-record",
        stateOrUt: "Test State",
        electionLevel: "state",
        freshnessStatus: "stale",
        freshnessReason: "Fixture is stale for regression coverage.",
      },
    ];

    const resolution = resolveOfficialTimelineRecords(
      {
        electionId: "lok-sabha-2024",
        stateOrUt: "Test State",
      },
      staleRecords,
    );

    expect(resolution.status).toBe("matched");
    expect(resolution.freshnessStatus).toBe("stale");
    expect(resolution.records[0]?.freshnessReason).toContain("stale");
  });
});
