import { getOfficialElectionDataset } from "@/lib/election/source-service";
import type { OfficialResource } from "@/lib/election/types";

import type { FAQEntry, SemanticSearchResult } from "./semantic-search-types";

const officialSourceStopWords = new Set([
  "and",
  "can",
  "chief",
  "commission",
  "do",
  "election",
  "electoral",
  "for",
  "get",
  "go",
  "help",
  "how",
  "in",
  "office",
  "officer",
  "official",
  "source",
  "the",
  "to",
  "voter",
  "website",
  "where",
]);

function normalizeOfficialSourceLookupText(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeOfficialSourceQuery(query: string) {
  return normalizeOfficialSourceLookupText(query)
    .split(" ")
    .filter((token) => token.length > 2 && !officialSourceStopWords.has(token));
}

function officialResourceToFaq(resource: OfficialResource): FAQEntry {
  return {
    id: `official-source-${resource.id}`,
    question: `Official source: ${resource.title}`,
    answer: `${resource.description} Official website: ${resource.url}`,
    category: "official_source",
    sourceUrl: resource.url,
    sourceLabel: resource.sourceLabel,
  };
}

export function cachedOfficialSourceSearch(
  query: string,
  maxResults: number = 5,
): SemanticSearchResult[] {
  const queryTokens = tokenizeOfficialSourceQuery(query);

  if (queryTokens.length === 0) {
    return [];
  }

  return getOfficialElectionDataset()
    .resources.map((resource) => {
      const searchable = normalizeOfficialSourceLookupText(
        [resource.id, resource.title, resource.sourceLabel, resource.url].join(" "),
      );
      const matchedTokens = queryTokens.filter((token) => searchable.includes(token));
      const score = matchedTokens.length / queryTokens.length;

      return {
        faq: officialResourceToFaq(resource),
        score,
      };
    })
    .filter((result) => result.score >= 0.6)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}
