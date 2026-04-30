import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import TimelinePage from "@/app/timeline/page";

describe("Timeline page", () => {
  it("renders official phase dates instead of static lifecycle labels", () => {
    render(<TimelinePage />);

    expect(
      screen.getByRole("heading", {
        name: /track official election dates by jurisdiction/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("region", { name: /official election timeline tracker/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /phase 1 polling/i })).toBeInTheDocument();
    expect(screen.getByText(/19 april 2024/i)).toBeInTheDocument();
    expect(screen.getByText(/last checked: 2026-04-29/i)).toBeInTheDocument();

    const calendarLinks = screen.getAllByRole("link", { name: /add to google calendar/i });
    expect(calendarLinks.length).toBeGreaterThan(0);
    expect(calendarLinks[0]).toHaveAttribute(
      "href",
      expect.stringContaining("calendar.google.com"),
    );
    expect(calendarLinks[0]).toHaveAttribute("href", expect.stringContaining("ctz=Asia%2FKolkata"));
    expect(calendarLinks[0]).toHaveAttribute("href", expect.stringContaining("Official+source"));
  });

  it("changes records when a state and constituency are selected", async () => {
    const user = userEvent.setup();
    render(<TimelinePage />);

    await user.type(screen.getByLabelText(/state or ut/i), "Uttar Pradesh");
    await user.type(screen.getByLabelText(/constituency/i), "Varanasi");

    expect(
      screen.getByRole("heading", { name: /varanasi parliamentary constituency polling/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /varanasi result publication/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/2 official phases shown/i)).toBeInTheDocument();
  });

  it("shows an explicit no-data state instead of guessing dates", async () => {
    const user = userEvent.setup();
    render(<TimelinePage />);

    await user.type(screen.getByLabelText(/state or ut/i), "Goa");

    expect(
      screen.getByRole("heading", { name: /no loaded official timeline for this jurisdiction/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/no verified timeline record is loaded for goa/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /add to google calendar/i })).not.toBeInTheDocument();
  });
});
