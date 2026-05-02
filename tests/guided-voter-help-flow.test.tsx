import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import {
  GuidedVoterHelpFlow,
  type GuidedHelpScenario,
} from "@/components/guided-help/guided-voter-help-flow";
import type { AssistantResponse } from "@/lib/assistant/contracts";

function response(overrides: Partial<AssistantResponse> = {}): AssistantResponse {
  return {
    mode: "guide",
    title: "Eligibility and roll-check steps",
    summary: "Use official voter services.",
    steps: ["Use Electoral Search.", "Use the Voters' Services Portal."],
    citations: [{ label: "Electoral Search", url: "https://electoralsearch.eci.gov.in/" }],
    lastUpdated: "2026-05-01",
    safetyNotice: "Neutral guidance only.",
    usedLiveModel: false,
    runtime: { source: "template", attemptedModels: [] },
    sourceConfidence: {
      status: "fresh",
      label: "Fresh official source match",
      detail: "Verified workflow.",
      citationUrls: ["https://electoralsearch.eci.gov.in/"],
    },
    ...overrides,
  };
}

const scenarios: GuidedHelpScenario[] = [
  {
    id: "first",
    label: "First-time voter",
    context: "Registration context",
    requestSummary: "First request summary",
    response: response(),
  },
  {
    id: "timeline",
    label: "Timeline lookup",
    context: "Timeline context",
    requestSummary: "Timeline request summary",
    response: response({
      mode: "timeline",
      title: "Official timeline for Varanasi",
      summary: "Loaded official timeline.",
      steps: ["1 June 2024 — Phase 7 Polling."],
    }),
  },
];

describe("GuidedVoterHelpFlow", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          query: "polling booth",
          method: "keyword",
          provider: "local_keyword_fallback",
          matchSource: "keyword_fallback",
          fallbackUsed: true,
          results: [
            {
              id: "polling",
              question: "How do I find my polling booth?",
              answer: "Use official lookup sources.",
              category: "polling",
              score: 0.9,
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    ) as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("preserves tablist, tabpanel, and semantic preview behavior", async () => {
    render(
      <GuidedVoterHelpFlow
        scenarios={scenarios}
        semanticPreviewQuery="polling booth"
        calendarLinks={[
          {
            id: "calendar",
            label: "Phase 1 Polling",
            dateLabel: "19 April 2024",
            href: "https://calendar.google.com/",
            sourceLabel: "ECI",
            sourceUrl: "https://www.eci.gov.in/",
          },
        ]}
      />,
    );

    const tablist = screen.getByRole("tablist", { name: /guided voter help scenarios/i });
    const firstTimeTab = within(tablist).getByRole("tab", { name: /first-time voter/i });
    expect(firstTimeTab).toHaveAttribute("aria-selected", "true");
    expect(firstTimeTab).toHaveAttribute("id", "guided-help-tab-first");
    expect(screen.getByRole("region", { name: /first-time voter path/i })).toHaveTextContent(
      /check your roll status/i,
    );
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      "guided-help-tab-first",
    );
    expect(await screen.findByText(/matched using keyword fallback/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /phase 1 polling/i })).toHaveAttribute(
      "href",
      "https://calendar.google.com/",
    );
  });

  it("switches selected scenario without changing tab semantics", async () => {
    const user = userEvent.setup();
    render(
      <GuidedVoterHelpFlow
        scenarios={scenarios}
        semanticPreviewQuery="polling booth"
        calendarLinks={[]}
      />,
    );

    await user.click(screen.getByRole("tab", { name: /timeline lookup/i }));

    expect(screen.getByRole("tab", { name: /timeline lookup/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      "guided-help-tab-timeline",
    );
    expect(screen.getByRole("heading", { name: /official timeline for varanasi/i })).toBeVisible();
    expect(screen.getByText(/timeline request summary/i)).toBeInTheDocument();
  });
});
