import { render, screen } from "@testing-library/react";

import CandidatesPage from "@/app/candidates/page";

describe("Candidates page", () => {
  it("renders mock candidate records in a structured table", () => {
    render(<CandidatesPage />);

    expect(
      screen.getByRole("heading", {
        name: /structured candidate information, kept neutral by design/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText(/asha menon/i)).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /affidavit portal/i }).length,
    ).toBeGreaterThan(0);
  });
});
