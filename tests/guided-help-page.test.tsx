import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import GuidedHelpPage from "@/app/guided-help/page";

describe("Guided voter help page", () => {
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
    expect(screen.getByText(/local_keyword_fallback/i)).toBeInTheDocument();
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
