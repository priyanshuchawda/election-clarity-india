"use client";

import { Search } from "lucide-react";

import { getSemanticSourceBadge } from "./semantic-source-badge";
import type { GuidedHelpSemanticPreview } from "./use-semantic-preview";

interface SemanticPreviewCardProps {
  semanticError: string | null;
  semanticLoading: boolean;
  semanticPreview: GuidedHelpSemanticPreview | null;
  semanticPreviewQuery: string;
}

export function SemanticPreviewCard({
  semanticError,
  semanticLoading,
  semanticPreview,
  semanticPreviewQuery,
}: SemanticPreviewCardProps) {
  return (
    <article
      className="rounded-[1.5rem] border border-border bg-background/80 p-5"
      aria-busy={semanticLoading}
    >
      <h3 className="flex items-center gap-2 font-serif text-2xl">
        <Search className="size-5 text-accent" aria-hidden="true" />
        Semantic FAQ
      </h3>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        Query: {semanticPreview?.query ?? semanticPreviewQuery}
      </p>
      <div role="status" aria-live="polite">
        {semanticLoading ? (
          <p className="mt-4 rounded-2xl border border-dashed border-border px-4 py-3 text-sm leading-6 text-muted-foreground">
            Checking semantic match source...
          </p>
        ) : null}

        {semanticError ? (
          <p className="mt-4 rounded-2xl border border-[#b42318]/30 bg-[#b42318]/10 px-4 py-3 text-sm leading-6 text-[#b42318]">
            {semanticError}
          </p>
        ) : null}

        {semanticPreview ? (
          <>
            <p className="mt-2 inline-flex rounded-full border border-border bg-panel px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              {getSemanticSourceBadge(semanticPreview.matchSource)}
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-6">
              {semanticPreview.results.slice(0, 2).map((result) => (
                <li key={result.id} className="rounded-2xl border border-border bg-panel px-4 py-3">
                  <span className="block font-semibold">{result.question}</span>
                  <span className="mt-1 block text-muted-foreground">{result.answer}</span>
                  {result.sourceUrl ? (
                    <a
                      className="mt-2 inline-flex text-xs font-semibold uppercase tracking-[0.14em] text-accent underline-offset-4 hover:underline"
                      href={result.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {result.sourceLabel ?? "Official source"}
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </article>
  );
}
