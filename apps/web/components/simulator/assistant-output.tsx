import type { RefObject } from "react";

import { LanguageSelector } from "@/components/translation/language-selector";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AssistantResponse } from "@/lib/ai/types";
import type { SimulatorHistoryEntry, SimulatorSession } from "@/lib/simulator/session-store";

import { GroundingPanel } from "./grounding-panel";
import {
  formatAssistantResponseForTranslation,
  formatTimestamp,
  getOutputStatusMessage,
} from "./simulator-utils";
import { SourceConfidencePanel } from "./source-confidence-panel";

function RuntimeBadge({ result }: { result: AssistantResponse }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-accent-foreground">
        {result.mode.replaceAll("_", " ")}
      </span>
      <span className="text-muted-foreground">
        {result.runtime.source === "primary" ? `Primary model: ${result.runtime.model}` : null}
        {result.runtime.source === "fallback" ? `Fallback model: ${result.runtime.model}` : null}
        {result.runtime.source === "template" ? "Template-backed" : null}
        {result.runtime.source === "refusal" ? "Refusal mode" : null}
      </span>
    </div>
  );
}

function AssistantResult({ result }: { result: AssistantResponse }) {
  return (
    <>
      <RuntimeBadge result={result} />
      <div>
        <h3 className="font-serif text-3xl leading-tight">{result.title}</h3>
        <p className="mt-3 leading-7 text-muted-foreground">{result.summary}</p>
      </div>
      <div>
        <p className="font-semibold uppercase tracking-[0.16em] text-muted-foreground">Steps</p>
        <ol className="mt-3 space-y-3">
          {result.steps.map((step) => (
            <li key={step} className="rounded-[1.25rem] bg-background/80 px-4 py-3 leading-7">
              {step}
            </li>
          ))}
        </ol>
      </div>
      <div>
        <p className="font-semibold uppercase tracking-[0.16em] text-muted-foreground">Citations</p>
        <ul className="mt-3 space-y-3">
          {result.citations.map((citation) => (
            <li key={citation.url}>
              <a
                className="font-semibold text-accent underline-offset-4 hover:underline"
                href={citation.url}
                target="_blank"
                rel="noreferrer"
              >
                {citation.label}
              </a>
            </li>
          ))}
        </ul>
        {result.sourceConfidence ? (
          <SourceConfidencePanel sourceConfidence={result.sourceConfidence} />
        ) : null}
      </div>
      {result.grounding ? <GroundingPanel grounding={result.grounding} /> : null}
      <div className="rounded-[1.25rem] bg-background/80 px-4 py-3 text-muted-foreground">
        <p>{result.safetyNotice}</p>
        <p className="mt-2">Last updated: {result.lastUpdated}</p>
        <p className="mt-2">
          Attempted models:{" "}
          {result.runtime.attemptedModels.length > 0
            ? result.runtime.attemptedModels.join(", ")
            : "none"}
        </p>
        {result.runtime.failureReason ? (
          <p className="mt-1">Runtime fallback reason: {result.runtime.failureReason}</p>
        ) : null}
      </div>
      <LanguageSelector
        sourceLabel="Latest assistant answer"
        sourceText={formatAssistantResponseForTranslation(result)}
      />
    </>
  );
}

function SessionHistory({
  currentSession,
  isPersistenceEnabled,
  reversedEntries,
}: {
  currentSession: SimulatorSession;
  isPersistenceEnabled: boolean;
  reversedEntries: SimulatorHistoryEntry[];
}) {
  return (
    <div className="space-y-3 rounded-[1.25rem] border border-border bg-background/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-foreground">Session history</p>
        <span className="text-sm text-muted-foreground">
          {currentSession.entries.length} turn
          {currentSession.entries.length === 1 ? "" : "s"}
        </span>
      </div>
      {currentSession.entries.length > 0 ? (
        <div className="max-h-[500px] w-full overflow-y-auto custom-scrollbar">
          <ol className="w-full space-y-3">
            {reversedEntries.map((entry) => (
              <li key={entry.id}>
                <div className="h-full rounded-[1rem] border border-border bg-panel px-4 py-3">
                  <p className="font-semibold text-foreground">{entry.question}</p>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {entry.response.summary}
                  </p>
                  <p className="mt-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    {entry.response.runtime.source} &middot; {formatTimestamp(entry.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="text-sm leading-7 text-muted-foreground">
          Generated answers for the active session will appear here
          {isPersistenceEnabled ? " and survive a browser refresh." : "."}
        </p>
      )}
    </div>
  );
}

export function AssistantOutput({
  currentSession,
  error,
  isPending,
  isPersistenceEnabled,
  outputHeadingRef,
  outputStatusId,
  outputTitleId,
  result,
  reversedEntries,
}: {
  currentSession: SimulatorSession;
  error: string | null;
  isPending: boolean;
  isPersistenceEnabled: boolean;
  outputHeadingRef: RefObject<HTMLHeadingElement | null>;
  outputStatusId: string;
  outputTitleId: string;
  result: AssistantResponse | null;
  reversedEntries: SimulatorHistoryEntry[];
}) {
  const outputStatusMessage = getOutputStatusMessage(isPending, error, result);

  return (
    <Card className="border-border/80 bg-panel/95">
      <CardHeader className="space-y-3">
        <CardTitle id={outputTitleId} ref={outputHeadingRef} tabIndex={-1}>
          Assistant output
        </CardTitle>
        <p className="text-sm leading-7 text-muted-foreground">
          The latest response stays attached to the active session, alongside the question history
          that produced it.
        </p>
      </CardHeader>
      <CardContent
        aria-busy={isPending}
        aria-describedby={outputStatusId}
        aria-labelledby={outputTitleId}
        className="space-y-4 text-sm"
        role="region"
      >
        <p
          id={outputStatusId}
          aria-atomic="true"
          className="rounded-[1.25rem] bg-background/80 px-4 py-3 font-medium text-muted-foreground"
          role="status"
        >
          {outputStatusMessage}
        </p>
        {error ? (
          <p
            className="rounded-[1.25rem] border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        {!result && !error ? (
          <p className="rounded-[1.25rem] border border-dashed border-border px-4 py-6 text-muted-foreground">
            Submit a question to see the structured assistant response.
          </p>
        ) : null}

        {result ? <AssistantResult result={result} /> : null}

        <SessionHistory
          currentSession={currentSession}
          isPersistenceEnabled={isPersistenceEnabled}
          reversedEntries={reversedEntries}
        />
      </CardContent>
    </Card>
  );
}
