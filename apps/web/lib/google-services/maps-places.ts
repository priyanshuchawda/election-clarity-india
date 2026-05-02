import type {
  AssistantGroundingMetadata,
  AssistantRequest,
  AssistantResponse,
} from "@/lib/ai/types";

import {
  buildOfficialGroundingSource,
  resolveOfficialDestinationByRecordId,
} from "./official-destination-lookup";
import {
  invalidInputResult,
  lookupPollingGuidancePlace,
  type PollingPlaceLookupOptions,
} from "./maps-places-provider";
import { resolvePollingGroundingPolicy } from "./maps-places-policy";

export {
  getOfficialDestinationFallbackLinks,
  getOfficialGroundingDestinationOptions,
  officialDestinationLookupDisclaimer,
  resolveOfficialDestinationByQuery,
} from "./official-destination-lookup";
export type {
  OfficialDestinationQueryResolution,
  OfficialGroundingDestinationOption,
} from "./official-destination-lookup";
export { resolvePollingGroundingPolicy } from "./maps-places-policy";
export { lookupPollingGuidancePlace, resolveGoogleMapsApiKey } from "./maps-places-provider";

export async function lookupOfficialDestinationPlace(
  recordId: string,
  options: PollingPlaceLookupOptions = {},
) {
  const destination = resolveOfficialDestinationByRecordId(recordId);

  if (!destination) {
    return {
      officialSource: undefined,
      lookup: invalidInputResult(),
    };
  }

  const officialSource = buildOfficialGroundingSource(destination);

  if (!officialSource) {
    return {
      officialSource: undefined,
      lookup: invalidInputResult(),
    };
  }

  return {
    officialSource,
    lookup: await lookupPollingGuidancePlace(officialSource, options),
  };
}

export async function buildPollingGroundingMetadata(
  request: AssistantRequest,
  response: AssistantResponse,
  options?: PollingPlaceLookupOptions,
): Promise<AssistantGroundingMetadata | undefined> {
  const policy = resolvePollingGroundingPolicy(request, response.mode, response);

  if (!policy.shouldReport) {
    return undefined;
  }

  if (!policy.allowed || !policy.officialSource) {
    return {
      provider: "google_places",
      required: policy.required,
      status: "not_allowed",
    };
  }

  const lookup = await lookupPollingGuidancePlace(policy.officialSource, options);

  return {
    provider: "google_places",
    required: policy.required,
    status: lookup.status,
    officialSource: policy.officialSource,
    place: lookup.place,
  };
}
