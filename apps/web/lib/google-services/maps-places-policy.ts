import type {
  AssistantGroundingOfficialSource,
  AssistantMode,
  AssistantRequest,
  AssistantResponse,
} from "@/lib/ai/types";

import { resolveOfficialDestinationSource } from "./official-destination-lookup";

const locationSensitivePattern =
  /(polling station|polling booth|polling location|polling office|booth|where.*vote|where.*poll|where is.*(eci|election commission)|election office|nearest election office|how do i reach|get there|directions|navigate|route|location)/i;
const requiredGroundingPattern =
  /(where is|where can i|nearest|how do i reach|get there|directions|navigate|route)/i;
const officialCitationPattern =
  /(eci\.gov\.in|voters\.eci\.gov\.in|electoralsearch\.eci\.gov\.in)/i;

export type PollingGroundingPolicy = {
  allowed: boolean;
  required: boolean;
  shouldReport: boolean;
  officialSource?: AssistantGroundingOfficialSource;
};

function supportsGroundingMode(mode: AssistantMode) {
  return mode === "guide" || mode === "scenario";
}

function hasOfficialSourceCitation(response: AssistantResponse) {
  return response.citations.some((citation) => officialCitationPattern.test(citation.url));
}

function isLocationSensitiveQuestion(question: string) {
  return locationSensitivePattern.test(question);
}

export function resolvePollingGroundingPolicy(
  request: AssistantRequest,
  mode: AssistantMode,
  response?: AssistantResponse,
): PollingGroundingPolicy {
  const isSupportedMode = supportsGroundingMode(mode);
  const hasLocationSignal = isLocationSensitiveQuestion(request.question);
  const hasSourceLinkage = response ? hasOfficialSourceCitation(response) : false;
  const officialSource = response
    ? resolveOfficialDestinationSource(request.question, response)
    : undefined;
  const shouldReport = isSupportedMode && hasLocationSignal && hasSourceLinkage;
  const allowed = shouldReport && officialSource !== undefined;

  return {
    allowed,
    required: hasLocationSignal && requiredGroundingPattern.test(request.question),
    shouldReport,
    officialSource,
  };
}
