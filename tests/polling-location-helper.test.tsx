import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import { PollingLocationHelper } from "@/components/guide/polling-location-helper";
import {
  getOfficialGroundingDestinationOptions,
  officialDestinationLookupDisclaimer,
} from "@/lib/google-services/maps-places";
import { buildGoogleMapsSearchUrl } from "@/lib/google-services/polling-location";

vi.mock("@/lib/firebase/app-check", () => ({
  getFirebaseAppCheckToken: vi.fn().mockResolvedValue("app-check-token"),
}));

describe("PollingLocationHelper", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  function renderHelper() {
    return render(
      <PollingLocationHelper
        electoralSearchUrl="https://electoralsearch.eci.gov.in/"
        officialDestinationOptions={getOfficialGroundingDestinationOptions()}
        officialPlacesDisclaimer={officialDestinationLookupDisclaimer}
        votersPortalUrl="https://voters.eci.gov.in/"
      />,
    );
  }

  it("builds a Google Maps search URL from official location details", () => {
    expect(
      buildGoogleMapsSearchUrl(
        "Government Girls Senior Secondary School, Booth 24",
        "Civil Lines, Delhi",
      ),
    ).toBe(
      "https://www.google.com/maps/search/?api=1&query=Government%20Girls%20Senior%20Secondary%20School%2C%20Booth%2024%2C%20Civil%20Lines%2C%20Delhi",
    );
  });

  it("renders a Maps link only after official location details are provided", () => {
    renderHelper();

    expect(
      screen.getByText(/add the official location name or address above to generate/i),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/official location name/i), {
      target: {
        value: "Government Girls Senior Secondary School, Booth 24",
      },
    });
    fireEvent.change(screen.getByLabelText(/official location address/i), {
      target: {
        value: "Civil Lines, Delhi",
      },
    });

    const mapsLink = screen.getByRole("link", {
      name: /open the official destination in google maps/i,
    });

    expect(mapsLink).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=Government%20Girls%20Senior%20Secondary%20School%2C%20Booth%2024%2C%20Civil%20Lines%2C%20Delhi",
    );
  });

  it("calls the server-side Places route for curated official destinations", async () => {
    global.fetch = (async (input, init) => {
      expect(input).toBe("/api/official-destination-place");
      expect(init?.method).toBe("POST");
      expect(init?.headers).toEqual({
        "Content-Type": "application/json",
        "x-firebase-appcheck": "app-check-token",
      });
      expect(init?.body).toBe(JSON.stringify({ recordId: "eci-headquarters" }));

      return new Response(
        JSON.stringify({
          provider: "google_places",
          status: "applied",
          disclaimer: officialDestinationLookupDisclaimer,
          source: {
            label: "Election Commission of India",
            url: "https://www.eci.gov.in/",
            lastCheckedAt: "2026-04-29",
            freshnessStatus: "reachable",
          },
          officialSource: {
            recordId: "eci-headquarters",
            label: "Election Commission of India",
            url: "https://www.eci.gov.in/",
            destinationLabel: "Election Commission of India headquarters",
            destinationAddress: "Nirvachan Sadan, Ashoka Road, New Delhi 110001, India",
          },
          place: {
            displayName: "Election Commission of India",
            formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
            googleMapsUri: "https://maps.google.com/?cid=123456",
          },
          fallbackLinks: [
            {
              label: "Voters' Services Portal",
              url: "https://voters.eci.gov.in/",
              lastCheckedAt: "2026-04-29",
            },
          ],
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );
    }) as typeof fetch;

    renderHelper();
    fireEvent.click(screen.getByRole("button", { name: /check with google places/i }));

    expect(
      await screen.findByText(/google places returned navigation context/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/does not identify, assign, or verify/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /open google maps navigation result/i }),
    ).toHaveAttribute("href", "https://maps.google.com/?cid=123456");
  });

  it("shows official fallback guidance when the server-side Places lookup has no result", async () => {
    global.fetch = (async () =>
      new Response(
        JSON.stringify({
          provider: "google_places",
          status: "unavailable",
          disclaimer: officialDestinationLookupDisclaimer,
          source: {
            label: "Election Commission of India",
            url: "https://www.eci.gov.in/",
            lastCheckedAt: "2026-04-29",
            freshnessStatus: "reachable",
          },
          fallbackLinks: [
            {
              label: "Electoral Search",
              url: "https://electoralsearch.eci.gov.in/",
              lastCheckedAt: "2026-04-29",
            },
          ],
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
          },
        },
      )) as typeof fetch;

    renderHelper();
    fireEvent.click(screen.getByRole("button", { name: /check with google places/i }));

    expect(await screen.findByText(/could not return a destination result/i)).toBeInTheDocument();
    expect(screen.getByText(/use the official source and fallback links/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /electoral search/i }).at(-1)).toHaveAttribute(
      "href",
      "https://electoralsearch.eci.gov.in/",
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /check with google places/i })).toBeEnabled(),
    );
  });
});
