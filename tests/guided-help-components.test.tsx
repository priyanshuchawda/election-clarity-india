import { render, screen } from "@testing-library/react";

import { CalendarLinksCard } from "@/components/guided-help/calendar-links-card";
import { NavigationBoundaryCard } from "@/components/guided-help/navigation-boundary-card";
import { getSemanticSourceBadge } from "@/components/guided-help/semantic-source-badge";
import { SemanticPreviewCard } from "@/components/guided-help/semantic-preview-card";

describe("guided help extracted components", () => {
  it("maps semantic match sources to visible badges", () => {
    expect(getSemanticSourceBadge("gemini_embeddings")).toBe(
      "Matched using Google Gemini Embeddings",
    );
    expect(getSemanticSourceBadge("cached_official_source")).toBe(
      "Matched from cached official source",
    );
    expect(getSemanticSourceBadge("keyword_fallback")).toBe("Matched using keyword fallback");
  });

  it("renders semantic loading, error, and result states with status semantics", () => {
    const { rerender } = render(
      <SemanticPreviewCard
        semanticError={null}
        semanticLoading
        semanticPreview={null}
        semanticPreviewQuery="voter registration"
      />,
    );

    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText(/checking semantic match source/i)).toBeInTheDocument();

    rerender(
      <SemanticPreviewCard
        semanticError={null}
        semanticLoading={false}
        semanticPreview={{
          query: "voter registration",
          method: "cached",
          provider: "local_keyword_fallback",
          matchSource: "cached_official_source",
          fallbackUsed: true,
          results: [
            {
              id: "official",
              question: "Official source: Voters' Services Portal",
              answer: "Official website: https://voters.eci.gov.in/",
              category: "official_source",
              sourceUrl: "https://voters.eci.gov.in/",
              sourceLabel: "Voters' Services Portal",
              score: 0.9,
            },
          ],
        }}
        semanticPreviewQuery="voter registration"
      />,
    );

    expect(screen.getByText(/matched from cached official source/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /voters' services portal/i })).toHaveAttribute(
      "href",
      "https://voters.eci.gov.in/",
    );
  });

  it("renders calendar and navigation boundary cards", () => {
    render(
      <>
        <CalendarLinksCard
          calendarLinks={[
            {
              id: "polling",
              label: "Phase 1 Polling",
              dateLabel: "19 April 2024",
              href: "https://calendar.google.com/calendar/render",
              sourceLabel: "ECI",
              sourceUrl: "https://www.eci.gov.in/",
            },
          ]}
        />
        <NavigationBoundaryCard />
      </>,
    );

    expect(screen.getByRole("link", { name: /phase 1 polling/i })).toHaveAttribute(
      "href",
      "https://calendar.google.com/calendar/render",
    );
    expect(screen.getByText(/does not discover or assign a polling booth/i)).toBeInTheDocument();
  });
});
