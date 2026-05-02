import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import GuidedHelpPage from "@/app/guided-help/page";

describe("Guided voter help page", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          query: "How do I find my assigned polling booth from official sources?",
          method: "keyword",
          provider: "local_keyword_fallback",
          matchSource: "keyword_fallback",
          fallbackUsed: true,
          results: [
            {
              id: "polling-booth-find",
              question: "How do I find my polling booth location?",
              answer: "Use the Voter Helpline App, NVSP, or Electoral Search.",
              category: "polling",
              score: 0.9,
            },
          ],
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
          },
        },
      ),
    ) as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("renders the visible end-to-end judge workflow", async () => {
    render(await GuidedHelpPage());

    expect(
      screen.getByRole("heading", {
        name: /guided voter help shows the full civic assistant path/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /pick user context and inspect the assistant decision/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /first-time voter path/i })).toHaveTextContent(
      /prepare for polling day/i,
    );

    const scenarioTabs = screen.getByRole("tablist", {
      name: /guided voter help scenarios/i,
    });
    expect(within(scenarioTabs).getByRole("tab", { name: /first-time voter/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(scenarioTabs).getByRole("tab", { name: /timeline lookup/i })).toBeInTheDocument();
    expect(within(scenarioTabs).getByRole("tab", { name: /safety refusal/i })).toBeInTheDocument();

    expect(screen.getByText(/mode: guide/i)).toBeInTheDocument();
    expect(screen.getByText(/runtime: template/i)).toBeInTheDocument();
    expect(screen.getByText(/confidence:/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /electoral search/i }).length).toBeGreaterThan(0);

    expect(screen.getByRole("heading", { name: /semantic faq/i })).toBeInTheDocument();
    expect(await screen.findByText(/matched using keyword fallback/i)).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/semantic-search",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          query: "How do I find my assigned polling booth from official sources?",
          maxResults: 2,
        }),
      }),
    );
    expect(screen.getByRole("heading", { name: /calendar links/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /phase 1 polling/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: /translate key guidance/i })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /use google maps only after an official polling station or election office is confirmed/i,
      }),
    ).toBeInTheDocument();
  });

  it("lets reviewers switch context and inspect different assistant routes", async () => {
    const user = userEvent.setup();
    render(await GuidedHelpPage());
    await screen.findByText(/matched using keyword fallback/i);

    await user.click(screen.getByRole("tab", { name: /timeline lookup/i }));
    expect(screen.getByText(/mode: timeline/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /official timeline for varanasi/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 june 2024/i)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /safety refusal/i }));
    expect(screen.getByText(/mode: refusal/i)).toBeInTheDocument();
    expect(screen.getByText(/runtime: refusal/i)).toBeInTheDocument();
    expect(screen.getByText(/can't recommend who to vote for/i)).toBeInTheDocument();
  });
});
