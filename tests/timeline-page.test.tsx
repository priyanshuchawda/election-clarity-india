import { render, screen } from "@testing-library/react";

import TimelinePage from "@/app/timeline/page";

describe("Timeline page", () => {
  it("renders the current-stage timeline flow", () => {
    render(<TimelinePage />);

    expect(
      screen.getByRole("heading", {
        name: /see where a voter sits in the election lifecycle/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText(/^current stage$/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /nominations and scrutiny/i }),
    ).toBeInTheDocument();
  });
});
