"use client";

import { ExternalLink, ShieldCheck } from "lucide-react";

import type { GuidedHelpScenario } from "./scenario-tabs";

function metadataValue(value: string | undefined) {
  return value && value.trim().length > 0 ? value : "not available";
}

interface AssistantDecisionPanelProps {
  scenario: GuidedHelpScenario;
  labelledById: string;
}

export function AssistantDecisionPanel({ labelledById, scenario }: AssistantDecisionPanelProps) {
  const response = scenario.response;

  return (
    <div
      id="guided-help-response"
      role="tabpanel"
      aria-labelledby={labelledById}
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
      <p className="mt-2 text-sm leading-7">{scenario.requestSummary}</p>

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
  );
}
