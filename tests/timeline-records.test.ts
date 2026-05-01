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

  it("includes selected official state assembly schedule samples across jurisdictions", () => {
    const stateRecords = officialTimelineRecords.filter(
      (record) => record.electionLevel === "state" && record.electionId.endsWith("assembly-2024"),
    );
    const states = new Set(stateRecords.map((record) => record.stateOrUt));

    expect(states).toEqual(new Set(["Andhra Pradesh", "Arunachal Pradesh", "Odisha", "Sikkim"]));
    expect(stateRecords).toHaveLength(10);

    for (const record of stateRecords) {
      expect(record.sourceUrl).toMatch(/^https:\/\/(elections24|results)\.eci\.gov\.in\//);
      expect(record.lastVerifiedAt).toBe("2026-05-01");
      expect(record.freshnessStatus).toBe("verified");
      expect(record.summary).not.toMatch(/complete india|all-india|nationwide/i);
    }
  });

  it("resolves Andhra Pradesh Assembly polling and counting records", () => {
    const resolution = resolveOfficialTimelineRecords({
      electionId: "andhra-pradesh-assembly-2024",
      stateOrUt: "Andhra Pradesh",
    });

    expect(resolution.status).toBe("matched");
    expect(resolution.records.map((record) => record.id)).toEqual([
      "ap-assembly-2024-polling",
      "ap-assembly-2024-counting",
    ]);
    expect(resolution.records.map((record) => record.dateLabel)).toEqual([
      "13 May 2024",
      "4 June 2024",
    ]);
  });

  it("resolves revised Arunachal Pradesh and Sikkim Assembly counting dates", () => {
    const arunachal = resolveOfficialTimelineRecords({
      electionId: "arunachal-pradesh-assembly-2024",
      stateOrUt: "Arunachal Pradesh",
    });
    const sikkim = resolveOfficialTimelineRecords({
      electionId: "sikkim-assembly-2024",
      stateOrUt: "Sikkim",
    });

    expect(arunachal.records.find((record) => record.phaseCode === "counting")?.dateLabel).toBe(
      "2 June 2024",
    );
    expect(sikkim.records.find((record) => record.phaseCode === "counting")?.dateLabel).toBe(
      "2 June 2024",
    );
  });

  it("resolves Odisha Assembly as four official polling phases", () => {
    const resolution = resolveOfficialTimelineRecords({
      electionId: "odisha-assembly-2024",
      stateOrUt: "Odisha",
    });

    expect(resolution.status).toBe("matched");
    expect(resolution.records.map((record) => record.id)).toEqual([
      "odisha-assembly-2024-phase-1",
      "odisha-assembly-2024-phase-2",
      "odisha-assembly-2024-phase-3",
      "odisha-assembly-2024-phase-4",
    ]);
    expect(resolution.records.map((record) => record.dateLabel)).toEqual([
      "13 May 2024",
      "20 May 2024",
      "25 May 2024",
      "1 June 2024",
    ]);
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
