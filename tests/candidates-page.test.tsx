import { render, screen } from "@testing-library/react";

import CandidatesPage from "@/app/candidates/page";

describe("Candidates page", () => {
  it("renders official source cards and direct source links", () => {
    render(<CandidatesPage />);

    expect(
      screen.getByRole("heading", {
        name: /structured candidate information, kept neutral by design/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /open candidate affidavit portal/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/declared criminal cases/i)).toBeInTheDocument();
  });
});
