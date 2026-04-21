import { classifyQuestion } from "@/lib/safety/classifier";

describe("safety classifier", () => {
  it("refuses direct voting recommendation requests", () => {
    const result = classifyQuestion("Who should I vote for in my constituency?");

    expect(result.refusal).toBe(true);
  });

  it("allows neutral process questions", () => {
    const result = classifyQuestion("What happens if my name is missing?");

    expect(result.refusal).toBe(false);
  });
});

