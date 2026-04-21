import { mockElectionDataset } from "@/lib/election/mock-data";

describe("mock election dataset", () => {
  it("contains exactly one current stage for timeline rendering", () => {
    const currentStages = mockElectionDataset.stages.filter(
      (stage) => stage.status === "current",
    );

    expect(currentStages).toHaveLength(1);
  });

  it("keeps candidate records structured and affidavit-linked", () => {
    expect(mockElectionDataset.candidates.length).toBeGreaterThan(0);

    for (const candidate of mockElectionDataset.candidates) {
      expect(candidate.affidavitUrl).toMatch(/^https:\/\/affidavit\.eci\.gov\.in/);
      expect(candidate.name.length).toBeGreaterThan(0);
      expect(candidate.constituency.length).toBeGreaterThan(0);
    }
  });
});

