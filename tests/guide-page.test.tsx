import { render, screen } from "@testing-library/react";

import GuidePage from "@/app/guide/page";

describe("Guide page", () => {
  it("renders official-source guidance and freshness metadata", () => {
    render(<GuidePage />);

    expect(
      screen.getByRole("heading", {
        name: /a step-by-step walkthrough for first-time voters in india/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText(/last checked: 2026-04-21/i)).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /voters' services portal/i }).length,
    ).toBeGreaterThan(0);
  });
});
