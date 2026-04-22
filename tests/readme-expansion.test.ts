import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("expanded README", () => {
  const readmePath = resolve(__dirname, "../README.md");
  const readme = readFileSync(readmePath, "utf-8");

  it("keeps the README at or above the documented expansion target", () => {
    expect(readme.trimEnd().split("\n").length).toBeGreaterThanOrEqual(250);
  });

  it("includes explicit security, testing, and contributing sections", () => {
    expect(readme).toContain("## Security Model");
    expect(readme).toContain("## Testing Strategy");
    expect(readme).toContain("## Contributing");
  });

  it("links readers to the trust and contribution references", () => {
    expect(readme).toContain("[SECURITY.md](./SECURITY.md)");
    expect(readme).toContain("[docs/security-review.md](./docs/security-review.md)");
    expect(readme).toContain("[CONTRIBUTING.md](./CONTRIBUTING.md)");
    expect(readme).toContain("[Privacy Policy](/privacy)");
    expect(readme).toContain("[Terms of Use](/terms)");
  });
});
