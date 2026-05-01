import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import {
  resetSimulatorSessionStorageForTests,
  simulatorSessionStorageKey,
} from "@/lib/simulator/session-store";

const successfulAssistantResponse = {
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
  sourceConfidence: {
    status: "generic",
    label: "Generic official guidance",
    detail: "This answer is not tied to a specific local jurisdiction.",
    citationUrls: ["https://voters.eci.gov.in/"],
  },
  usedLiveModel: false,
  runtime: {
    source: "template",
    attemptedModels: [],
  },
};

function loadFirstSampleQuestion() {
  fireEvent.click(
    screen.getByRole("button", {
      name: /what happens if my name is missing on polling day\?/i,
    }),
  );
}

describe("SimulatorPlayground", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetSimulatorSessionStorageForTests();
    window.localStorage.clear();
  });

  it("lets the user load a sample question and render a successful response", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => successfulAssistantResponse,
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
    expect(screen.getByRole("region", { name: /source confidence/i })).toHaveTextContent(
      /generic official guidance/i,
    );
    expect(screen.getByText(/not tied to a specific local jurisdiction/i)).toBeInTheDocument();
    expect(screen.getByText(/template-backed/i)).toBeInTheDocument();
  });

  it("keeps manual draft entry editable without reinserting a sample question", async () => {
    const { SimulatorPlayground } = await import("@/components/simulator/simulator-playground");

    render(<SimulatorPlayground />);

    const questionInput = screen.getByRole("textbox", {
      name: /question/i,
    }) as HTMLTextAreaElement;

    expect(questionInput).toHaveValue("");

    fireEvent.change(questionInput, {
      target: { value: "Explain VVPAT in simple words." },
    });

    expect(questionInput).toHaveValue("Explain VVPAT in simple words.");
  });

  it("submits language and accessibility preferences through the assistant contract", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ...successfulAssistantResponse,
        summary:
          "Language preference: shape wording for Hindi. Accessibility preference: use ordered, plain-language steps suitable for plain language, screen reader.",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { SimulatorPlayground } = await import("@/components/simulator/simulator-playground");

    render(<SimulatorPlayground />);

    fireEvent.change(screen.getByLabelText(/response language/i), {
      target: { value: "Hindi" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /plain language/i }));
    fireEvent.click(screen.getByRole("checkbox", { name: /screen reader friendly/i }));

    expect(
      screen.getByText(/selected answer preferences: hindi; plain language, screen reader/i),
    ).toBeInTheDocument();

    loadFirstSampleQuestion();
    fireEvent.click(screen.getByRole("button", { name: /generate response/i }));

    await screen.findByRole("heading", { name: /guide answer/i });

    const requestBody = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string);
    expect(requestBody).toMatchObject({
      contractVersion: "2",
      userConstraints: {
        language: "Hindi",
        responseStyle: "concise",
        accessibilityNeeds: ["plain language", "screen reader"],
      },
    });
    expect(
      screen.getAllByText(/language preference: shape wording for hindi/i).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/plain language, screen reader/i).length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/assistant response ready/i);
    });
  });

  it("translates the full latest assistant answer through the backend route", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (input === "/api/assistant") {
        return {
          ok: true,
          json: async () => successfulAssistantResponse,
        };
      }

      expect(input).toBe("/api/translate");
      const requestBody = JSON.parse(String(init?.body));
      expect(requestBody).toMatchObject({
        targetLanguage: "hi",
        sourceLanguage: "en",
      });
      expect(requestBody.text).toContain("Guide answer");
      expect(requestBody.text).toContain("Use the official flow.");
      expect(requestBody.text).toContain("1. Check the voter portal.");
      expect(requestBody.text).toContain("Guide answers are educational.");

      return new Response(
        JSON.stringify({
          translatedText: "पूरा सहायक उत्तर",
          targetLanguage: "hi",
          success: true,
          usedFallback: false,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const { SimulatorPlayground } = await import("@/components/simulator/simulator-playground");

    render(<SimulatorPlayground />);

    loadFirstSampleQuestion();
    fireEvent.click(screen.getByRole("button", { name: /generate response/i }));

    await screen.findByRole("heading", { name: /guide answer/i });
    expect(screen.getByRole("heading", { name: /translate key guidance/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^translate$/i }));

    expect(await screen.findByText("पूरा सहायक उत्तर")).toBeInTheDocument();
  });

  it("renders privacy copy and clears all local simulator history", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => successfulAssistantResponse,
      }),
    );

    const { SimulatorPlayground } = await import("@/components/simulator/simulator-playground");

    render(<SimulatorPlayground />);

    expect(screen.getByText(/local history privacy/i)).toBeInTheDocument();
    expect(screen.getByText(/stores session titles, draft questions/i)).toBeInTheDocument();
    expect(screen.getByText(/up to 30 days/i)).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: /persist simulator history on this device/i }),
    ).toBeChecked();

    loadFirstSampleQuestion();
    fireEvent.click(screen.getByRole("button", { name: /generate response/i }));

    await screen.findByRole("heading", { name: /guide answer/i });

    fireEvent.click(screen.getByRole("button", { name: /clear all history/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/submit a question to see the structured assistant response/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/0 turns/i)).toBeInTheDocument();
  });

  it("lets users remove individual sessions and checkpoints and disable persistence", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => successfulAssistantResponse,
      }),
    );

    const { SimulatorPlayground } = await import("@/components/simulator/simulator-playground");

    render(<SimulatorPlayground />);

    loadFirstSampleQuestion();
    fireEvent.click(screen.getByRole("button", { name: /generate response/i }));
    await screen.findByRole("heading", { name: /guide answer/i });

    fireEvent.click(screen.getByRole("button", { name: /save checkpoint/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /delete checkpoint: checkpoint 1/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /delete checkpoint: checkpoint 1/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /delete checkpoint: checkpoint 1/i }),
      ).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /new session/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /delete session: session 2/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /delete session: session 2/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /delete session: session 2/i }),
      ).not.toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("checkbox", { name: /persist simulator history on this device/i }),
    );

    expect(
      screen.getByRole("checkbox", { name: /persist simulator history on this device/i }),
    ).not.toBeChecked();
    expect(window.localStorage.getItem(simulatorSessionStorageKey)).toBeNull();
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

    loadFirstSampleQuestion();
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

  it("renders applied grounding with official attribution and navigation-only copy", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          mode: "scenario",
          title: "Polling office navigation",
          summary: "Use official source first.",
          steps: ["Verify the official destination.", "Use Maps only for navigation."],
          citations: [
            {
              label: "Election Commission of India",
              url: "https://www.eci.gov.in/",
            },
          ],
          lastUpdated: "2026-04-22",
          safetyNotice: "Scenario guidance is procedural.",
          usedLiveModel: false,
          runtime: {
            source: "template",
            attemptedModels: [],
          },
          grounding: {
            provider: "google_places",
            required: true,
            status: "applied",
            officialSource: {
              recordId: "eci-headquarters",
              label: "Election Commission of India",
              url: "https://www.eci.gov.in/",
              destinationLabel: "Election Commission of India headquarters",
              destinationAddress: "Nirvachan Sadan, Ashoka Road, New Delhi 110001, India",
            },
            place: {
              placeId: "place-123",
              displayName: "Election Commission of India",
              formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
              googleMapsUri: "https://maps.google.com/?cid=123456",
            },
          },
        }),
      }),
    );

    const { SimulatorPlayground } = await import("@/components/simulator/simulator-playground");

    render(<SimulatorPlayground />);

    loadFirstSampleQuestion();
    fireEvent.click(screen.getByRole("button", { name: /generate response/i }));

    await screen.findByRole("heading", { name: /polling office navigation/i });

    expect(screen.getByRole("heading", { name: /grounding status/i })).toBeInTheDocument();
    expect(screen.getByText("applied")).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /election commission of india/i })[0],
    ).toHaveAttribute("href", "https://www.eci.gov.in/");
    expect(screen.getAllByText(/nirvachan sadan, ashoka road/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("link", { name: /open navigation in google maps/i })).toHaveAttribute(
      "href",
      "https://maps.google.com/?cid=123456",
    );
    expect(screen.getByText(/google maps is navigation-only/i)).toBeInTheDocument();
  });

  it.each([
    ["unavailable", /could not return a verified navigation result/i],
    ["invalid_input", /could not be validated/i],
    ["not_configured", /google places is not configured in this environment/i],
  ])("renders degraded grounding state %s", async (status, copy) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          mode: "scenario",
          title: "Degraded grounding",
          summary: "Use official source first.",
          steps: ["Verify the official destination."],
          citations: [
            {
              label: "Election Commission of India",
              url: "https://www.eci.gov.in/",
            },
          ],
          lastUpdated: "2026-04-22",
          safetyNotice: "Scenario guidance is procedural.",
          usedLiveModel: false,
          runtime: {
            source: "template",
            attemptedModels: [],
          },
          grounding: {
            provider: "google_places",
            required: true,
            status,
          },
        }),
      }),
    );

    const { SimulatorPlayground } = await import("@/components/simulator/simulator-playground");

    render(<SimulatorPlayground />);

    loadFirstSampleQuestion();
    fireEvent.click(screen.getByRole("button", { name: /generate response/i }));

    await screen.findByRole("heading", { name: /degraded grounding/i });

    expect(screen.getByRole("heading", { name: /grounding status/i })).toBeInTheDocument();
    expect(screen.getByText(status.replaceAll("_", " "))).toBeInTheDocument();
    expect(screen.getByText(copy)).toBeInTheDocument();
  });
});
