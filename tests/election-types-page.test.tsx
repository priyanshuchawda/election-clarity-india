import { render, screen } from "@testing-library/react";

import ElectionTypesPage from "@/app/election-types/page";
import { electionTypeEducationRecords } from "@/lib/election/election-type-education";

describe("Election types page", () => {
  it("renders all required election type education sections", () => {
    render(<ElectionTypesPage />);

    expect(
      screen.getByRole("heading", {
        name: /learn which indian election process applies before asking for dates or steps/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /current-fact boundary/i })).toBeInTheDocument();

    for (const record of electionTypeEducationRecords) {
      expect(screen.getByRole("heading", { name: record.name })).toBeInTheDocument();
      expect(screen.getByText(record.dataBoundary)).toBeInTheDocument();
      expect(screen.getByText(record.assistantSafePrompt)).toBeInTheDocument();
    }
  });

  it("links official sources and explains uncertainty instead of fabricating local facts", () => {
    render(<ElectionTypesPage />);

    expect(
      screen.getAllByRole("link", { name: /election commission of india/i }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: /state election commission, odisha/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(/does not claim live municipal schedules/i)).toBeInTheDocument();
    expect(screen.getByText(/ordinary voters do not vote directly/i)).toBeInTheDocument();
  });
});
