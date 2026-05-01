import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("expanded README", () => {
  const readmePath = resolve(__dirname, "../README.md");
  const readme = readFileSync(readmePath, "utf-8");

  const getSection = (heading: string) => {
    const lines = readme.split("\n");
    const startIndex = lines.findIndex((line) => line.trim() === `## ${heading}`);

    expect(startIndex).toBeGreaterThanOrEqual(0);

    const endIndex = lines.findIndex(
      (line, index) => index > startIndex && line.trim().startsWith("## "),
    );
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

  it("includes challenge alignment, demo flow, assumptions, and environment boundaries", () => {
    for (const heading of [
      "Challenge Vertical",
      "Problem Statement",
      "Solution Summary",
      "Differentiators",
      "Implementation Evidence Map",
      "Judge Demo Flow",
      "Assumptions And Limitations",
    ]) {
      expect(readme).toContain(`## ${heading}`);
    }

    expect(readme).toMatch(/Indian election\s+process clarity/);
    expect(readme).toContain("Who should I vote for?");
    expect(readme).toContain("[.env.example](./.env.example)");
    expect(readme).toContain("GEMINI_API_KEY");
    expect(readme).toContain("Server-side only");
    expect(readme).toContain("not a live all-India election database");
    expect(readme).toContain("[evidence/ai-judge-evidence-map.md]");
  });

  it("separates google services, AI capabilities, and features into distinct sections", () => {
    expect(readme).toContain("process clarity");

    const googleServices = getSection("Google Services Used");
    const aiCapabilities = getSection("AI Capabilities");
    const features = getSection("Key Features");
    const architecture = getSection("Architecture");

    expect(googleServices).toContain("Gemini AI");
    expect(googleServices).toContain("Google Cloud Translation");
    expect(googleServices).toContain("Google Maps");
    expect(googleServices).toContain("Google Calendar");
    expect(googleServices).toContain("Firebase");
    expect(googleServices).toContain("Cloud Run");
    expect(aiCapabilities).toContain("Function Calling");
    expect(aiCapabilities).toContain("Semantic Search");
    expect(aiCapabilities).toContain("does not assign or verify booths");
    expect(features).toContain("Voter guide");
    expect(architecture).toContain("seed service with freshness metadata");
  });

  it("maps challenge requirements to concrete product evidence", () => {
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
  });

  it("links readers to the trust and contribution references", () => {
    expect(readme).toContain("[SECURITY.md](./SECURITY.md)");
    expect(readme).toContain("[docs/security-review.md](./docs/security-review.md)");
    expect(readme).toContain("[CONTRIBUTING.md](./CONTRIBUTING.md)");
    expect(readme).toContain("[Privacy Policy](/privacy)");
    expect(readme).toContain("[Terms of Use](/terms)");
  });
});
