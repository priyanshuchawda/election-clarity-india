import { timelineRecordsToCitations } from "@/lib/assistant/citations";
import {
  buildGenericSourceConfidence,
  buildTimelineSourceConfidence,
} from "@/lib/assistant/source-confidence";
import { getOfficialElectionDataset } from "@/lib/election/source-service";
import { resolveOfficialTimelineRecords } from "@/lib/election/timeline-records";

describe("assistant source confidence helpers", () => {
  it("builds generic confidence for broad official guidance", () => {
    const confidence = buildGenericSourceConfidence([
      { label: "Election Commission of India", url: "https://www.eci.gov.in/" },
    ]);

    expect(confidence).toMatchObject({
      status: "generic",
      label: "Generic official guidance",
      citationUrls: ["https://www.eci.gov.in/"],
    });
  });

  it("marks local timeline requests without jurisdiction as jurisdiction mismatch", () => {
    const dataset = getOfficialElectionDataset();
    const resolution = resolveOfficialTimelineRecords(
      { electionId: "lok-sabha-2024", constituency: "Varanasi" },
      dataset.domainModel.phases,
    );
    const confidence = buildTimelineSourceConfidence(
      resolution,
      timelineRecordsToCitations(resolution),
    );

    expect(confidence.status).toBe("jurisdiction_mismatch");
    expect(confidence.label).toBe("Jurisdiction needed");
  });

  it("marks unsupported local timeline lookups as unavailable", () => {
    const dataset = getOfficialElectionDataset();
    const resolution = resolveOfficialTimelineRecords(
      { electionId: "lok-sabha-2024", stateOrUt: "Unsupported State" },
      dataset.domainModel.phases,
    );
    const confidence = buildTimelineSourceConfidence(
      resolution,
      timelineRecordsToCitations(resolution),
    );

    expect(confidence.status).toBe("unavailable");
    expect(confidence.label).toBe("No official local record loaded");
  });
});
