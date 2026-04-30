import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import CandidatesPage from "@/app/candidates/page";
import { CandidateRecordExplorer } from "@/components/candidates/candidate-record-explorer";
import type { OfficialCandidateRecord } from "@/lib/election/candidate-records";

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

  it("renders searchable official candidate records with neutral labels", async () => {
    const user = userEvent.setup();

    render(<CandidatesPage />);

    expect(screen.getByRole("heading", { name: "NARENDRA MODI" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "AJAY RAI" })).toBeInTheDocument();
    expect(screen.getAllByText(/votes recorded by eci/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/does not rank, endorse, or recommend candidates/i).length,
    ).toBeGreaterThan(0);

    await user.type(screen.getByLabelText(/search official candidate records/i), "Ajay");

    expect(screen.queryByRole("heading", { name: "NARENDRA MODI" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "AJAY RAI" })).toBeInTheDocument();
  });

  it("renders empty and stale-source states", async () => {
    const user = userEvent.setup();
    const staleRecord: OfficialCandidateRecord = {
      id: "stale-record",
      name: "SAMPLE VERIFIED RECORD",
      party: "Independent",
      stateOrUt: "Example State",
      constituency: "Example Constituency",
      election: "Archived election",
      resultStatus: "Result declared",
      sourceLabel: "ECI archived result",
      sourceUrl: "https://results.eci.gov.in/",
      affidavitPortalUrl: "https://affidavit.eci.gov.in/",
      lastVerifiedAt: "2024-06-04",
      freshnessStatus: "stale",
      fields: [{ label: "Record type", value: "Official ECI result record" }],
    };

    render(<CandidateRecordExplorer records={[staleRecord]} />);

    expect(screen.getByText(/stale source/i)).toBeInTheDocument();

    await user.type(
      screen.getByRole("textbox", { name: /search official candidate records/i }),
      "missing",
    );

    expect(
      screen.getByRole("heading", { name: /no official candidate record in this dataset/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open official eci result lookup/i })).toHaveAttribute(
      "href",
      "https://results.eci.gov.in/",
    );
    expect(screen.getByRole("link", { name: /open candidate affidavit portal/i })).toHaveAttribute(
      "href",
      "https://affidavit.eci.gov.in/",
    );
    expect(
      screen.getByText(/does not rank, endorse, or recommend candidates/i),
    ).toBeInTheDocument();
  });
});
