import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, vi } from "vitest";

import { LanguageSelector } from "@/components/translation/language-selector";

vi.mock("@/lib/firebase/app-check", () => ({
  getFirebaseAppCheckToken: vi.fn().mockResolvedValue("app-check-token"),
}));

describe("LanguageSelector", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders an accessible language selector and calls only the backend translate route", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          translatedText: "मतदाता यात्रा",
          targetLanguage: "hi",
          success: true,
          usedFallback: false,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LanguageSelector
        sourceLabel="Journey summary"
        sourceText="This journey explains voting steps without political advice."
      />,
    );

    expect(screen.getByRole("heading", { name: /translate key guidance/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/language/i)).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText(/language/i), "hi");
    await userEvent.click(screen.getByRole("button", { name: /translate/i }));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/translate",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-firebase-appcheck": "app-check-token",
        },
      }),
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      text: "This journey explains voting steps without political advice.",
      targetLanguage: "hi",
      sourceLanguage: "en",
    });
    expect(await screen.findByText("मतदाता यात्रा")).toBeInTheDocument();
  });

  it("surfaces backend failures in an alert without exposing implementation details", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Unsupported source language." }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    render(<LanguageSelector sourceLabel="Election type summary" sourceText="Translate me." />);

    await userEvent.click(screen.getByRole("button", { name: /translate/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unsupported source language.");
  });
});
