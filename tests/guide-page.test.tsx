import { render, screen } from "@testing-library/react";

import GuidePage from "@/app/guide/page";

describe("Guide page", () => {
  it("renders first-time voter sections and the polling checklist", () => {
    render(<GuidePage />);

    expect(
      screen.getByRole("heading", {
        name: /a step-by-step walkthrough for first-time voters in india/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /guide sections/i }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /polling-day checklist/i }),
    ).toBeInTheDocument();
  });
});

