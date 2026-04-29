import {
  buildCivicElectionDomainModel,
  findCivicDomainModelGaps,
} from "@/lib/election/domain-model";
import { officialCandidateRecords } from "@/lib/election/candidate-records";
import { officialTimelineRecords } from "@/lib/election/timeline-records";
import {
  getOfficialElectionDataset,
  normalizeOfficialResources,
} from "@/lib/election/source-service";
import type { OfficialTimelineRecord } from "@/lib/election/types";

describe("civic election domain model", () => {
  it("covers the civic entities required by the roadmap", () => {
    const model = getOfficialElectionDataset().domainModel;

    expect(model.schemaVersion).toBe("civic-election-domain/v1");
    expect(model.elections.some((election) => election.id === "lok-sabha-2024")).toBe(true);
    expect(model.jurisdictions.map((jurisdiction) => jurisdiction.name)).toEqual(
      expect.arrayContaining(["India", "Uttar Pradesh", "Varanasi"]),
    );
    expect(model.constituencies.map((constituency) => constituency.name)).toContain("Varanasi");
    expect(model.phases.map((phase) => phase.phaseCode)).toEqual(
      expect.arrayContaining(["polling", "counting", "results"]),
    );
    expect(model.deadlines.length).toBe(model.phases.length);
    expect(model.candidates.map((candidate) => candidate.name)).toEqual(
      expect.arrayContaining(["NARENDRA MODI", "AJAY RAI"]),
    );
    expect(model.officialNotices.map((notice) => notice.noticeType)).toEqual(
      expect.arrayContaining(["schedule", "result"]),
    );
    expect(model.pollingWorkflows[0]?.steps.join(" ")).toContain("official voter-service records");
  });

  it("keeps provenance, citation, and freshness relationships internally consistent", () => {
    const model = getOfficialElectionDataset().domainModel;

    expect(findCivicDomainModelGaps(model)).toEqual([]);
    expect(model.citations.some((citation) => citation.sourceType === "official_notice")).toBe(
      true,
    );
    expect(model.citations.some((citation) => citation.sourceType === "result_record")).toBe(true);
    expect(model.freshness).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ownerType: "phase",
          ownerId: "ge-2024-up-varanasi-poll",
          status: "verified",
          provenance: "official-timeline-record",
        }),
        expect.objectContaining({
          ownerType: "candidate",
          ownerId: "pc-2024-up-varanasi-narendra-modi",
          status: "verified",
        }),
      ]),
    );
  });

  it("surfaces stale data through the shared domain freshness model", () => {
    const staleTimelineRecords: OfficialTimelineRecord[] = [
      {
        ...officialTimelineRecords[0],
        id: "ge-2024-test-stale-phase",
        stateOrUt: "Test State",
        electionLevel: "state",
        freshnessStatus: "stale",
        freshnessReason: "Regression fixture for stale timeline data.",
      },
    ];
    const model = buildCivicElectionDomainModel({
      generatedAt: "2026-04-29",
      resources: normalizeOfficialResources(),
      timelineRecords: staleTimelineRecords,
      candidateRecords: officialCandidateRecords,
    });

    expect(model.freshness).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ownerType: "phase",
          ownerId: "ge-2024-test-stale-phase",
          status: "stale",
          reason: "Regression fixture for stale timeline data.",
        }),
      ]),
    );
  });

  it("detects schema relationship gaps before fixtures can silently drift", () => {
    const model = getOfficialElectionDataset().domainModel;
    const brokenModel = {
      ...model,
      citations: model.citations.filter((citation) => citation.sourceType !== "official_notice"),
    };

    expect(findCivicDomainModelGaps(brokenModel)).toEqual(
      expect.arrayContaining([expect.stringContaining("missing-citation")]),
    );
  });
});
