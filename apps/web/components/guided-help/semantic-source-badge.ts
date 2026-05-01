import type { GuidedHelpSemanticPreview } from "./use-semantic-preview";

export function getSemanticSourceBadge(
  source: GuidedHelpSemanticPreview["matchSource"] | undefined,
) {
  switch (source) {
    case "gemini_embeddings":
      return "Matched using Google Gemini Embeddings";
    case "cached_official_source":
      return "Matched from cached official source";
    case "google_search_grounding":
      return "Grounded with Google Search";
    case "keyword_fallback":
    default:
      return "Matched using keyword fallback";
  }
}
