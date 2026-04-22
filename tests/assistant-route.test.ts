import { POST } from "@/app/api/assistant/route";

describe("assistant route", () => {
  it("returns structured JSON for a valid question", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: "Explain VVPAT in simple words.",
        }),
      }),
    );

    expect(response.status).toBe(200);

    const payload = await response.json();

    expect(payload.mode).toBe("myth_check");
    expect(payload.steps.length).toBeGreaterThan(0);
  });

  it("rejects missing questions", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      }),
    );

    expect(response.status).toBe(400);
  });

  it("rejects non-string questions", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: 42,
        }),
      }),
    );

    expect(response.status).toBe(400);
  });
});
