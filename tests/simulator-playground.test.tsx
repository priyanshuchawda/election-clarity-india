import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

describe("SimulatorPlayground", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lets the user load a sample question and render a successful response", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        mode: "guide",
        title: "Guide answer",
        summary: "Use the official flow.",
        steps: ["Check the voter portal.", "Confirm your polling details."],
        citations: [
          {
            label: "Voters' Services Portal",
            url: "https://voters.eci.gov.in/",
          },
        ],
        lastUpdated: "2026-04-22",
        safetyNotice: "Guide answers are educational.",
        usedLiveModel: false,
        runtime: {
          source: "template",
          attemptedModels: [],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { SimulatorPlayground } = await import("@/components/simulator/simulator-playground");

    render(<SimulatorPlayground />);

    expect(screen.getByRole("status")).toHaveTextContent(/ready for the next question/i);

    fireEvent.click(
      screen.getByRole("button", {
        name: /how do i check candidate affidavits\?/i,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /generate response/i }));

    await screen.findByRole("heading", { name: /guide answer/i });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/assistant",
      expect.objectContaining({
        method: "POST",
      }),
    );
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/assistant response ready/i);
    });
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /assistant output/i })).toHaveFocus();
    });
    expect(screen.getByText(/voters' services portal/i)).toBeInTheDocument();
    expect(screen.getByText(/template-backed/i)).toBeInTheDocument();
  });

  it("renders an error state when the assistant route fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          error: "Unable to process the request right now.",
        }),
      }),
    );

    const { SimulatorPlayground } = await import("@/components/simulator/simulator-playground");

    render(<SimulatorPlayground />);

    fireEvent.click(screen.getByRole("button", { name: /generate response/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /unable to process the request right now/i,
      );
    });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/assistant request failed/i);
    });
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /assistant output/i })).toHaveFocus();
    });
  });
});
