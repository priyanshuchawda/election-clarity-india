import { render, screen, within } from "@testing-library/react";

import JourneyPage from "@/app/journey/page";
import { voterJourneyStages } from "@/lib/election/voter-journey";

describe("Voter journey page", () => {
  it("renders the full source-backed voter journey with all required stages", () => {
    render(<JourneyPage />);

    expect(
      screen.getByRole("heading", {
        name: /follow the indian election process from first question to official result/i,
      }),
    ).toBeInTheDocument();

    const journeyList = screen.getByRole("list", { name: /full voter journey stages/i });

    for (const stage of voterJourneyStages) {
      expect(within(journeyList).getByRole("heading", { name: stage.title })).toBeInTheDocument();
      expect(screen.getByText(stage.assistantPrompt)).toBeInTheDocument();
    }

    expect(screen.getByRole("heading", { name: /understand election type/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /check eligibility/i })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /register or update voter details/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /track election timeline/i })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /learn candidates, symbols, and affidavits/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /prepare for polling day/i })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /understand counting and results/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /know complaint and help channels/i }),
    ).toBeInTheDocument();
  });

  it("exposes official citations, assistant prompts, and verified Google Calendar links", () => {
    render(<JourneyPage />);

    expect(
      screen.getAllByRole("link", { name: /voters' services portal/i }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: /election commission of india/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole("heading", { name: /assistant prompt suggestion/i })).toHaveLength(
      voterJourneyStages.length,
    );

    const calendarLinks = screen.getAllByRole("link", { name: /add verified date/i });
    expect(calendarLinks.length).toBeGreaterThan(0);
    for (const link of calendarLinks) {
      expect(link).toHaveAttribute("href", expect.stringContaining("calendar.google.com"));
      expect(link).toHaveAttribute("href", expect.stringContaining("ctz=Asia%2FKolkata"));
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });
});
