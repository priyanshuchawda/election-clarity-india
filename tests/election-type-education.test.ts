import {
  electionTypeEducationRecords,
  getElectionTypeEducation,
} from "@/lib/election/election-type-education";

describe("election type education records", () => {
  it("covers the required Indian election types with source-backed boundaries", () => {
    expect(electionTypeEducationRecords.map((record) => record.slug)).toEqual([
      "lok-sabha",
      "vidhan-sabha",
      "rajya-sabha",
      "municipal",
      "panchayat",
      "by-election",
    ]);

    for (const record of electionTypeEducationRecords) {
      expect(record.name).toBeTruthy();
      expect(record.processSteps.length).toBeGreaterThanOrEqual(3);
      expect(record.citations.length).toBeGreaterThan(0);
      expect(record.dataBoundary).toMatch(/does not claim|does not currently|process education/i);
      for (const citation of record.citations) {
        expect(citation.url).toMatch(/^https:\/\//);
      }
    }
  });

  it("marks indirect and local-body elections without pretending ordinary polling data exists", () => {
    expect(getElectionTypeEducation("rajya-sabha")?.voterRelevance).toMatch(/indirect/i);
    expect(getElectionTypeEducation("municipal")?.whoConductsIt).toMatch(
      /State Election Commission/i,
    );
    expect(getElectionTypeEducation("panchayat")?.dataBoundary).toMatch(/does not claim live/i);
  });
});
