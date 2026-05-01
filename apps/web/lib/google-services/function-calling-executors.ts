/**
 * Function Calling Executors — Real Tool Implementations
 *
 * Actual execution logic for Gemini function calling tools.
 * These implementations connect to server-side election and Google service
 * helpers and return structured output for the model follow-up turn.
 *
 * @module google-services/function-calling-executors
 */

import {
  translateText as translateTextService,
  type SupportedLanguageCode,
  isSupportedLanguage,
} from "./translation-service";
import {
  ELECTION_FAQ_ENTRIES,
  semanticSearch,
  type SemanticSearchConfig,
} from "./semantic-search-engine";
import {
  getOfficialDestinationFallbackLinks,
  getOfficialGroundingDestinationOptions,
  officialDestinationLookupDisclaimer,
} from "./maps-places";

/**
 * Execute text translation via Google Cloud Translation API.
 *
 * @param text - Text to translate.
 * @param targetLanguage - Target language code.
 * @returns Translation result with translated text.
 */
export async function translateText(
  text: string,
  targetLanguage: string,
): Promise<{
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  success: boolean;
}> {
  if (!isSupportedLanguage(targetLanguage)) {
    return {
      translatedText: text,
      sourceLanguage: "en",
      targetLanguage,
      success: false,
    };
  }

  const result = await translateTextService({
    text,
    targetLanguage: targetLanguage as SupportedLanguageCode,
  });

  return {
    translatedText: result.translatedText,
    sourceLanguage: result.sourceLanguage,
    targetLanguage: result.targetLanguage,
    success: result.success,
  };
}

/**
 * Provide official polling booth or election office lookup guidance.
 *
 * The legacy tool name is retained for Gemini compatibility, but the executor
 * deliberately does not discover or assign polling booths from a generic map
 * query. Booth-level facts must come from ECI/state election services.
 *
 * @param location - Area, address, or official destination context from the user.
 * @param searchType - Official lookup path requested.
 * @returns Official lookup guidance, boundaries, and curated destination records.
 */
export async function findPollingBooth(
  location: string,
  searchType?: string,
): Promise<{
  locationQuery: string;
  requestedSearchType: string;
  status: "official_lookup_required";
  confidence: "official_source_required";
  limitation: string;
  officialLookupSteps: string[];
  officialTools: Array<{
    label: string;
    url: string;
    lastCheckedAt?: string;
  }>;
  officialDestinations: ReturnType<typeof getOfficialGroundingDestinationOptions>;
  mapsNavigationPolicy: {
    googlePlacesUse: "official_destination_only";
    canAssignPollingBooth: false;
    disclaimer: string;
  };
}> {
  const normalizedSearchType =
    searchType === "election_office" || searchType === "official_election_office"
      ? "official_election_office"
      : searchType === "voter_registration_centre" || searchType === "voter_service_portal"
        ? "voter_service_portal"
        : "official_booth_lookup";

  return {
    locationQuery: location,
    requestedSearchType: normalizedSearchType,
    status: "official_lookup_required",
    confidence: "official_source_required",
    limitation:
      "This assistant cannot determine, assign, or verify an official polling booth. Booth-level lookup must be completed through ECI or state election services using the voter's registered details.",
    officialLookupSteps: [
      "Open the Voters' Services Portal or Electoral Search and verify your voter record using official details.",
      "Use the official polling station, part, and serial details shown by the election service; do not rely on a generic maps search for assignment.",
      "For help, use the Voter Helpline app or call 1950, and follow state election commission instructions where applicable.",
      "Use Google Maps only after an official source has already provided the exact destination name and address.",
    ],
    officialTools: getOfficialDestinationFallbackLinks(),
    officialDestinations: getOfficialGroundingDestinationOptions(),
    mapsNavigationPolicy: {
      googlePlacesUse: "official_destination_only",
      canAssignPollingBooth: false,
      disclaimer: officialDestinationLookupDisclaimer,
    },
  };
}

/**
 * Search election FAQs using Gemini Embeddings semantic search.
 *
 * @param query - Search query.
 * @param maxResults - Maximum results.
 * @returns Matching FAQ entries with scores and retrieval metadata.
 */
export async function searchFaq(
  query: string,
  maxResults: number,
  config?: Pick<
    SemanticSearchConfig,
    "apiKey" | "embeddingGenerator" | "embeddingCacheKey" | "minScore"
  >,
): Promise<{
  query: string;
  results: Array<{
    id: string;
    question: string;
    answer: string;
    category: string;
    score: number;
  }>;
  totalFaqs: number;
  method: "semantic" | "keyword";
  model: string;
  provider: "gemini_embedding" | "local_keyword_fallback";
  matchSource: "gemini_embeddings" | "keyword_fallback" | "cached_official_source";
  source: "semanticSearch";
  fallbackUsed: boolean;
}> {
  const searchResult = await semanticSearch(query, {
    ...config,
    maxResults,
  });

  return {
    query,
    results: searchResult.results.map((r) => ({
      id: r.faq.id,
      question: r.faq.question,
      answer: r.faq.answer,
      category: r.faq.category,
      score: Math.round(r.score * 1000) / 1000,
    })),
    totalFaqs: ELECTION_FAQ_ENTRIES.length,
    method: searchResult.method === "cached" ? "keyword" : searchResult.method,
    model: searchResult.model ?? "keyword_fallback",
    provider: searchResult.method === "semantic" ? "gemini_embedding" : "local_keyword_fallback",
    matchSource: searchResult.matchSource,
    source: "semanticSearch",
    fallbackUsed: searchResult.method !== "semantic",
  };
}
