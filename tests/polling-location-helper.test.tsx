import { fireEvent, render, screen } from "@testing-library/react";

import { PollingLocationHelper } from "@/components/guide/polling-location-helper";
import { buildGoogleMapsSearchUrl } from "@/lib/google-services/polling-location";

describe("PollingLocationHelper", () => {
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
    render(
      <PollingLocationHelper
        electoralSearchUrl="https://electoralsearch.eci.gov.in/"
        votersPortalUrl="https://voters.eci.gov.in/"
      />,
    );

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
});
