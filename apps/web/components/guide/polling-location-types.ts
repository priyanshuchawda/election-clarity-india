import type { OfficialGroundingDestinationOption } from "@/lib/google-services/maps-places";

export type PollingLocationHelperProps = {
  electoralSearchUrl: string;
  officialDestinationOptions: OfficialGroundingDestinationOption[];
  officialPlacesDisclaimer: string;
  votersPortalUrl: string;
};

export type OfficialDestinationLookupResponse = {
  provider: "google_places";
  status: "applied" | "invalid_input" | "unavailable" | "not_configured";
  disclaimer: string;
  requestId?: string;
  source?: {
    label: string;
    url: string;
    lastCheckedAt: string;
    freshnessStatus: string;
  };
  destination?: {
    recordId: string;
    label: string;
    jurisdiction: string;
    purpose: string;
    address: string;
  };
  officialSource?: {
    recordId: string;
    label: string;
    url: string;
    destinationLabel: string;
    destinationAddress: string;
  };
  place?: {
    placeId?: string;
    displayName: string;
    formattedAddress: string;
    googleMapsUri: string;
  };
  fallbackLinks: Array<{
    label: string;
    url: string;
    lastCheckedAt: string;
  }>;
};
