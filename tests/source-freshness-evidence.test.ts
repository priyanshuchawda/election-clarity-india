import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

type SourceFreshness = {
  defaultLastCheckedAt: string;
  staleAfterDays: number;
  resources: Record<
    string,
    {
      lastCheckedAt: string;
      lastAttemptedAt: string;
      status: string;
      statusCode?: number;
      checkedUrl: string;
      contentChecksum?: string;
      contentLength?: number;
      provenance: string;
      error: string | null;
    }
  >;
};

describe("source freshness evidence artifact", () => {
  const root = resolve(__dirname, "..");
  const evidencePath = resolve(root, "evidence/source-freshness.md");
  const freshnessPath = resolve(root, "apps/web/data/official-source-freshness.json");
  const readEvidence = () => readFileSync(evidencePath, "utf-8");
  const freshness = JSON.parse(readFileSync(freshnessPath, "utf-8")) as SourceFreshness;

  it("exists and links back to source grounding and freshness metadata", () => {
    const evidence = readEvidence();

    expect(existsSync(evidencePath)).toBe(true);
    expect(evidence).toContain("../docs/SOURCE_GROUNDING.md");
    expect(evidence).toContain("../apps/web/data/official-source-freshness.json");
    expect(evidence).toContain("../tests/official-sources.test.ts");
    expect(evidence).toContain("../tests/source-grounding-doc.test.ts");
  });

  it("summarizes the checked source dates, stale policy, and real-time limitation", () => {
    const evidence = readEvidence();
    const normalizedEvidence = evidence.replace(/\s+/g, " ");

    expect(evidence).toContain(`Default last checked date: \`${freshness.defaultLastCheckedAt}\``);
    expect(evidence).toContain(`Stale threshold: \`${freshness.staleAfterDays} days\``);
    expect(evidence).toContain("does not claim real-time freshness");
    expect(normalizedEvidence).toContain(
      "runtime source confidence must show stale or unverified status",
    );
  });

  it("covers every freshness resource recorded in JSON", () => {
    const evidence = readEvidence();

    for (const [sourceId, source] of Object.entries(freshness.resources)) {
      expect(evidence).toContain(`\`${sourceId}\``);
      expect(evidence).toContain(source.checkedUrl);
      expect(evidence).toContain(`\`${source.status}\``);
      expect(evidence).toContain(`\`${source.lastCheckedAt}\``);
      expect(evidence).toContain(`\`${source.lastAttemptedAt}\``);
      expect(evidence).toContain(`\`${source.provenance}\``);

      if (source.statusCode !== undefined) {
        expect(evidence).toContain(`\`${source.statusCode}\``);
      }

      if (source.contentChecksum) {
        expect(evidence).toContain(source.contentChecksum);
      }

      if (source.contentLength !== undefined) {
        expect(evidence).toContain(source.contentLength.toLocaleString("en-US"));
      }

      if (source.error) {
        expect(evidence).toContain(`\`${source.error}\``);
      }
    }
  });
});
