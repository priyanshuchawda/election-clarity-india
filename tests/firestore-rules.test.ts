import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Firestore security rules", () => {
  const rules = readFileSync(resolve(__dirname, "../firestore.rules"), "utf-8");

  it("limits operator role reads to the signed-in user's own active role document", () => {
    expect(rules).toContain("match /operator-roles/{uid}");
    expect(rules).toContain("request.auth.uid == uid");
    expect(rules).toContain("data.active is bool");
    expect(rules).toContain("data.role is string");
    expect(rules).toContain("role in ['operator', 'admin']");
    expect(rules).toContain("allow get: if isOwnRoleDocument(uid)");
  });

  it("denies operator role listing, client writes, and every other collection", () => {
    expect(rules).toContain("allow list, create, update, delete: if false");
    expect(rules).toContain("match /{document=**}");
    expect(rules).toContain("allow read, write: if false");
  });
});
