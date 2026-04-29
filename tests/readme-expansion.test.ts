import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("expanded README", () => {
  const readmePath = resolve(__dirname, "../README.md");
  const readme = readFileSync(readmePath, "utf-8");

  const getSection = (heading: string) => {
    const lines = readme.split("\n");
    const startIndex = lines.findIndex((line) => line === `## ${heading}`);

    expect(startIndex).toBeGreaterThanOrEqual(0);

    const endIndex = lines.findIndex((line, index) => index > startIndex && line.startsWith("## "));
    return lines.slice(startIndex + 1, endIndex === -1 ? undefined : endIndex).join("\n");
  };

  const parseTableRows = (section: string) =>
    section
      .split("\n")
      .filter((line) => line.trim().startsWith("|"))
      .slice(2)
      .map((line) =>
        line
          .split("|")
          .slice(1, -1)
          .map((cell) => cell.trim()),
      );

  it("keeps the README at or above the documented expansion target", () => {
    expect(readme.trimEnd().split("\n").length).toBeGreaterThanOrEqual(250);
  });

  it("includes explicit security, testing, and contributing sections", () => {
    expect(readme).toContain("## Security Model");
    expect(readme).toContain("## Testing Strategy");
    expect(readme).toContain("## Contributing");
  });

  it("separates implemented capability from limitations and roadmap work", () => {
    expect(readme).toContain("education prototype");
    expect(readme).not.toContain(
      "official-source-backed guidance, Gemini-powered explanations, and Cloud Run deployment",
    );

    const implementation = getSection("Current Implementation");
    const limitations = getSection("Current Limitations");
    const roadmap = getSection("Roadmap Work");
    const architecture = getSection("Architecture");

    expect(implementation).toContain("electoral roll checks");
    expect(limitations).toContain("small, curated seed set");
    expect(limitations).toContain("not complete ECI data parity");
    expect(limitations).toContain("Gemini enhancement is optional");
    expect(limitations).toContain("[docs/release-confidence.md](./docs/release-confidence.md)");
    expect(roadmap).toContain("expand official election data ingestion");
    expect(roadmap).toContain("[docs/qa-report.md](./docs/qa-report.md)");
    expect(architecture).toContain("seed service with freshness metadata");
    expect(readme).toMatch(/Places grounding quality\s+signals/);
  });

  it("maps challenge requirements to concrete product evidence and assumptions", () => {
    const section = getSection("Challenge Requirement Mapping");
    const rows = parseTableRows(section);
    const evidenceByRequirement = new Map(
      rows.map(([requirement, evidence]) => [requirement, evidence]),
    );

    expect(Array.from(evidenceByRequirement.keys())).toEqual(
      expect.arrayContaining([
        "Election Process Education",
        "Official-source grounding",
        "Safety and neutrality",
        "Accessibility and usability",
        "Production readiness",
      ]),
    );

    for (const requirement of evidenceByRequirement.keys()) {
      expect(evidenceByRequirement.get(requirement)).toMatch(/.{40,}/);
    }

    expect(evidenceByRequirement.get("Election Process Education")).toMatch(
      /registration checks|polling-day preparation|candidate affidavit lookup/i,
    );
    expect(evidenceByRequirement.get("Official-source grounding")).toMatch(/ECI|official/i);
    expect(evidenceByRequirement.get("Safety and neutrality")).toMatch(/refuses|persuasion/i);
    expect(evidenceByRequirement.get("Official-source grounding")).toContain(
      "apps/web/data/official-source-freshness.json",
    );
    expect(evidenceByRequirement.get("Production readiness")).toContain(
      "[docs/release-confidence.md](./docs/release-confidence.md)",
    );
    expect(evidenceByRequirement.get("Production readiness")).toContain(
      "[docs/qa-report.md](./docs/qa-report.md)",
    );

    expect(section).toMatch(/Assumptions:.*Election Process Education/i);
    expect(section).toMatch(/avoids legal advice/i);
    expect(section).toMatch(/recommendation about who to vote for/i);
  });

  it("links readers to the trust and contribution references", () => {
    expect(readme).toContain("[SECURITY.md](./SECURITY.md)");
    expect(readme).toContain("[docs/security-review.md](./docs/security-review.md)");
    expect(readme).toContain("[CONTRIBUTING.md](./CONTRIBUTING.md)");
    expect(readme).toContain("[Privacy Policy](/privacy)");
    expect(readme).toContain("[Terms of Use](/terms)");
  });
});
