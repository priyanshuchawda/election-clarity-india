"use client";

import { useEffect, useState } from "react";

import { getFirebaseAppCheckToken } from "@/lib/firebase/app-check";

export interface GuidedHelpSemanticPreview {
  query: string;
  method: "semantic" | "keyword" | "cached";
  provider: "gemini_embedding" | "local_keyword_fallback";
  matchSource:
    | "gemini_embeddings"
    | "keyword_fallback"
    | "cached_official_source"
    | "google_search_grounding";
  fallbackUsed: boolean;
  results: Array<{
    id: string;
    question: string;
    answer: string;
    category: string;
    sourceUrl?: string;
    sourceLabel?: string;
    score: number;
  }>;
}

async function fetchSemanticPreview(query: string): Promise<GuidedHelpSemanticPreview> {
  const appCheckToken = await getFirebaseAppCheckToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (appCheckToken) {
    headers["x-firebase-appcheck"] = appCheckToken;
  }

  const response = await fetch("/api/semantic-search", {
    method: "POST",
    headers,
    body: JSON.stringify({
      query,
      maxResults: 2,
    }),
  });
  const payload = (await response.json()) as GuidedHelpSemanticPreview & { error?: string };

  if (!response.ok) {
    throw new Error(payload.error ?? "Semantic search failed.");
  }

  return payload;
}

export function useSemanticPreview(query: string) {
  const [semanticPreview, setSemanticPreview] = useState<GuidedHelpSemanticPreview | null>(null);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const [semanticLoading, setSemanticLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    fetchSemanticPreview(query)
      .then((result) => {
        if (!isActive) return;
        setSemanticError(null);
        setSemanticPreview(result);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setSemanticPreview(null);
        setSemanticError(error instanceof Error ? error.message : "Semantic search failed.");
      })
      .finally(() => {
        if (!isActive) return;
        setSemanticLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [query]);

  return {
    semanticError,
    semanticLoading,
    semanticPreview,
  };
}
