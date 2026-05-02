import { render, screen } from "@testing-library/react";

import Home from "@/app/page";

describe("Home page", () => {
  it("renders the civic product message and phase cards", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", {
        name: /get guided election-process help, grounded in official sources/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /open guided assistant/i })).toHaveAttribute(
      "href",
      "/guided-help",
    );
    expect(screen.getByRole("link", { name: /read first-time voter guide/i })).toHaveAttribute(
      "href",
      "/guide",
    );

    expect(screen.getByRole("heading", { name: /first-time voter guide/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /guided voter help/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /full voter journey/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /election type guide/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /election timeline tracker/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /candidate explorer/i })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: /scenario simulator/i })).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /pick the task that matches/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/common voter tasks/i)).toBeInTheDocument();
    expect(screen.queryByText(/issue-linked prs/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/cloud run/i)).not.toBeInTheDocument();
  });
});
