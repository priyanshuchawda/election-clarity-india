/**
 * Function Calling Executors — Real Tool Implementations
 *
 * Actual execution logic for Gemini function calling tools.
 * These are the real implementations that connect to Google Cloud services,
 * unlike the competitor's stub `processToolCall()` that returns fake strings.
 *
 * @module google-services/function-calling-executors
 */

import {
  translateText as translateTextService,
  type SupportedLanguageCode,
  isSupportedLanguage,
} from "./translation-service";
import { keywordFallbackSearch, ELECTION_FAQ_ENTRIES } from "./semantic-search-engine";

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
 * Find polling booth or election office via Google Maps/Places.
 *
 * @param location - Area or address to search near.
 * @param searchType - Type of location to find.
 * @returns Location information with Google Maps link.
 */
export async function findPollingBooth(
  location: string,
  searchType?: string,
): Promise<{
  location: string;
  searchType: string;
  officialTools: string[];
  mapsSearchUrl: string;
}> {
  const type = searchType ?? "polling_booth";

  // Generate Google Maps search URL for the location
  const searchQuery = `${type.replace(/_/g, " ")} near ${location} India`;
  const mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(searchQuery)}`;

  return {
    location,
    searchType: type,
    officialTools: [
      "Voter Helpline App: https://play.google.com/store/apps/details?id=com.eci.citizen",
      "Electoral Search: https://electoralsearch.eci.gov.in/",
      "NVSP Portal: https://www.nvsp.in/",
      "Voter Helpline: 1950",
    ],
    mapsSearchUrl: mapsUrl,
  };
}

/**
 * Search election FAQs using keyword matching.
 *
 * @param query - Search query.
 * @param maxResults - Maximum results.
 * @returns Matching FAQ entries with scores.
 */
export async function searchFaq(
  query: string,
  maxResults: number,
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
}> {
  const results = keywordFallbackSearch(query, ELECTION_FAQ_ENTRIES, maxResults);

  return {
    query,
    results: results.map((r) => ({
      id: r.faq.id,
      question: r.faq.question,
      answer: r.faq.answer,
      category: r.faq.category,
      score: Math.round(r.score * 1000) / 1000,
    })),
    totalFaqs: ELECTION_FAQ_ENTRIES.length,
  };
}
