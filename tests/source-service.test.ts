import { CANDIDATE_GUIDE_SEEDS } from "@/data/candidate-guide-seeds";
import { GUIDE_SECTION_SEEDS } from "@/data/guide-section-seeds";
import { LIFECYCLE_STAGE_SEEDS } from "@/data/lifecycle-stage-seeds";
import { getOfficialElectionDataset } from "@/lib/election/source-service";

describe("source service data modules", () => {
  it("loads guide, lifecycle, and candidate seeds from data modules", () => {
    const dataset = getOfficialElectionDataset();

    expect(dataset.guideSections).toHaveLength(GUIDE_SECTION_SEEDS.length);
    expect(dataset.lifecycleStages).toHaveLength(LIFECYCLE_STAGE_SEEDS.length);
    expect(dataset.candidateGuides).toHaveLength(CANDIDATE_GUIDE_SEEDS.length);
  });

  it("defensively clones nested seed arrays before exposing dataset guidance", () => {
    const dataset = getOfficialElectionDataset();

    expect(dataset.guideSections[0].items).not.toBe(GUIDE_SECTION_SEEDS[0].items);
    expect(dataset.lifecycleStages[0].sourceResourceIds).not.toBe(
      LIFECYCLE_STAGE_SEEDS[0].sourceResourceIds,
    );
    expect(dataset.candidateGuides[0].availableFields).not.toBe(
      CANDIDATE_GUIDE_SEEDS[0].availableFields,
    );
  });

  it("keeps seed source resource ids resolvable in the official dataset", () => {
    const dataset = getOfficialElectionDataset();
    const resourceIds = new Set(dataset.resources.map((resource) => resource.id));

    for (const section of GUIDE_SECTION_SEEDS) {
      for (const resourceId of section.sourceResourceIds) {
        expect(resourceIds.has(resourceId)).toBe(true);
      }
    }
    for (const stage of LIFECYCLE_STAGE_SEEDS) {
      for (const resourceId of stage.sourceResourceIds) {
        expect(resourceIds.has(resourceId)).toBe(true);
      }
    }
    for (const guide of CANDIDATE_GUIDE_SEEDS) {
      expect(resourceIds.has(guide.sourceResourceId)).toBe(true);
    }
  });
});
