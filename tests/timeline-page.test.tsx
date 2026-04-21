import { render, screen } from "@testing-library/react";

import TimelinePage from "@/app/timeline/page";

describe("Timeline page", () => {
  it("renders official lifecycle stages instead of mock stage status", () => {
    render(<TimelinePage />);

    expect(
      screen.getByRole("heading", {
        name: /see where a voter sits in the election lifecycle/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /candidate filing visibility/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/last checked: 2026-04-21/i)).toBeInTheDocument();
  });
});

