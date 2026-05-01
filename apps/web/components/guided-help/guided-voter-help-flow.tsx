"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Languages,
  MapPin,
  Search,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { getFirebaseAppCheckToken } from "@/lib/firebase/app-check";
import type { AssistantResponse } from "@/lib/assistant/contracts";

export interface GuidedHelpScenario {
  id: string;
  label: string;
  context: string;
  requestSummary: string;
  response: AssistantResponse;
}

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

export interface GuidedHelpCalendarLink {
  id: string;
  label: string;
  dateLabel: string;
  href: string;
  sourceLabel: string;
  sourceUrl: string;
}

interface GuidedVoterHelpFlowProps {
  scenarios: GuidedHelpScenario[];
  semanticPreviewQuery: string;
  calendarLinks: GuidedHelpCalendarLink[];
}

function metadataValue(value: string | undefined) {
  return value && value.trim().length > 0 ? value : "not available";
}

function getSemanticSourceBadge(source: GuidedHelpSemanticPreview["matchSource"] | undefined) {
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

export function GuidedVoterHelpFlow({
  scenarios,
  semanticPreviewQuery,
  calendarLinks,
}: GuidedVoterHelpFlowProps) {
  const [selectedScenarioId, setSelectedScenarioId] = useState(scenarios[0]?.id ?? "");
  const [semanticPreview, setSemanticPreview] = useState<GuidedHelpSemanticPreview | null>(null);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const [semanticLoading, setSemanticLoading] = useState(true);
  const selectedScenario = useMemo(
    () => scenarios.find((scenario) => scenario.id === selectedScenarioId) ?? scenarios[0],
    [scenarios, selectedScenarioId],
  );

  useEffect(() => {
    let isActive = true;

    fetchSemanticPreview(semanticPreviewQuery)
      .then((result) => {
        if (!isActive) return;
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
  }, [semanticPreviewQuery]);

  if (!selectedScenario) {
    return null;
  }

  const response = selectedScenario.response;

  return (
    <section
      aria-labelledby="guided-help-flow-heading"
      className="rounded-[2rem] border border-border/80 bg-panel/95 p-6 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)] md:p-8"
    >
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">
            Guided Voter Help
          </p>
          <h2 id="guided-help-flow-heading" className="mt-3 font-serif text-4xl leading-tight">
            Pick user context and inspect the assistant decision.
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            These presets exercise deterministic civic routing first, then expose source confidence,
            fallback status, and official citations a judge can verify.
          </p>

          <div className="mt-6 grid gap-3" role="tablist" aria-label="Guided voter help scenarios">
            {scenarios.map((scenario) => {
              const selected = scenario.id === selectedScenario.id;

              return (
                <button
                  key={scenario.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="guided-help-response"
                  className={[
                    "rounded-[1.25rem] border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/70",
                    selected
                      ? "border-accent bg-accent/12 text-foreground"
                      : "border-border bg-background/80 text-muted-foreground hover:bg-foreground/5",
                  ].join(" ")}
                  onClick={() => setSelectedScenarioId(scenario.id)}
                >
                  <span className="block font-semibold text-foreground">{scenario.label}</span>
                  <span className="mt-1 block leading-6">{scenario.context}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          id="guided-help-response"
          role="tabpanel"
          aria-live="polite"
          className="rounded-[1.5rem] border border-border bg-background/80 p-5"
        >
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Mode: {response.mode}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              Runtime: {response.runtime.source}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              Confidence: {response.sourceConfidence?.status ?? "unknown"}
            </span>
            {response.runtime.groundingSources?.includes("google_search_grounding") ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                Grounded with Google Search
              </span>
            ) : null}
          </div>

          <p className="mt-5 text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            User context
          </p>
          <p className="mt-2 text-sm leading-7">{selectedScenario.requestSummary}</p>

          <h3 className="mt-5 font-serif text-3xl leading-tight">{response.title}</h3>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{response.summary}</p>

          <ol className="mt-5 space-y-3 text-sm leading-7">
            {response.steps.slice(0, 4).map((step) => (
              <li key={step} className="rounded-2xl border border-border bg-panel px-4 py-3">
                {step}
              </li>
            ))}
          </ol>

          <div className="mt-5 rounded-2xl border border-border bg-panel p-4">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
              Runtime metadata
            </p>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-muted-foreground">Fallback reason</dt>
                <dd>{metadataValue(response.runtime.failureReason)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-muted-foreground">Source confidence</dt>
                <dd>{response.sourceConfidence?.label ?? "No confidence metadata"}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-5">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
              Official citations
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              {response.citations.map((citation) => (
                <a
                  key={`${citation.label}-${citation.url}`}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-panel px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  href={citation.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {citation.label}
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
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
                    <li
                      key={result.id}
                      className="rounded-2xl border border-border bg-panel px-4 py-3"
                    >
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

        <article className="rounded-[1.5rem] border border-border bg-background/80 p-5">
          <h3 className="flex items-center gap-2 font-serif text-2xl">
            <CalendarPlus className="size-5 text-accent" aria-hidden="true" />
            Calendar links
          </h3>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Only verified official timeline records get Google Calendar actions.
          </p>
          <div className="mt-4 space-y-3">
            {calendarLinks.map((link) => (
              <Button key={link.id} asChild variant="outline" className="w-full justify-start">
                <a href={link.href} target="_blank" rel="noopener noreferrer">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  {link.label}: {link.dateLabel}
                </a>
              </Button>
            ))}
          </div>
        </article>

        <article className="rounded-[1.5rem] border border-border bg-background/80 p-5">
          <h3 className="flex items-center gap-2 font-serif text-2xl">
            <MapPin className="size-5 text-accent" aria-hidden="true" />
            Navigation boundary
          </h3>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Google Places is limited to verified official destinations. The assistant does not
            discover or assign a polling booth.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-panel px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            <Languages className="size-3.5" aria-hidden="true" />
            Translation has explicit original-text fallback
          </p>
        </article>
      </div>
    </section>
  );
}
