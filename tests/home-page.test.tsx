import { render, screen } from "@testing-library/react";

import Home from "@/app/page";

describe("Home page", () => {
  it("renders the civic product message and phase cards", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", {
        name: /understand india's election process without the noise/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /first-time voter guide/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /full voter journey/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /election type guide/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /election timeline tracker/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /candidate explorer/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /scenario simulator/i })).toBeInTheDocument();
  });
});
