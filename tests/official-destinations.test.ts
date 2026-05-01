import { OFFICIAL_GROUNDING_DESTINATIONS } from "@/data/official-destinations";
import {
  getOfficialGroundingDestinationOptions,
  resolveOfficialDestinationByQuery,
} from "@/lib/google-services/maps-places";
import { officialDestinationSchema } from "@/lib/google-services/official-destination-schema";

describe("official destination data", () => {
  it("keeps curated destination records valid and alias-addressable", () => {
    for (const destination of OFFICIAL_GROUNDING_DESTINATIONS) {
      expect(() => officialDestinationSchema.parse(destination)).not.toThrow();
      expect(destination.aliases.length).toBeGreaterThan(0);
    }

    expect(OFFICIAL_GROUNDING_DESTINATIONS.map((destination) => destination.recordId)).toContain(
      "eci-headquarters",
    );
  });

  it("projects data records into public destination options with official source metadata", () => {
    const options = getOfficialGroundingDestinationOptions();

    expect(options.length).toBe(OFFICIAL_GROUNDING_DESTINATIONS.length);
    expect(options.find((option) => option.recordId === "eci-headquarters")).toMatchObject({
      sourceUrl: "https://www.eci.gov.in/",
      sourceFreshnessStatus: expect.any(String),
    });
  });

  it("resolves jurisdiction queries from the data-module aliases", () => {
    expect(resolveOfficialDestinationByQuery("voter help in Maharashtra")).toMatchObject({
      matchType: "jurisdiction",
      matchedAlias: "maharashtra",
      destination: {
        recordId: "ceo-maharashtra-office",
      },
    });
  });
});
