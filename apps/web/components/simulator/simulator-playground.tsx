"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type FormEvent,
  type MutableRefObject,
} from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getFirebaseAppCheckToken } from "@/lib/firebase/app-check";
import {
  addSimulatorSession,
  appendHistoryEntryToCurrentSession,
  getCurrentSimulatorSession,
  getSimulatorSessionServerSnapshot,
  getSimulatorSessionSnapshot,
  restoreCheckpointForCurrentSession,
  saveCheckpointForCurrentSession,
  selectSimulatorSession,
  subscribeToSimulatorSessionState,
  updateCurrentSessionDraft,
  updateSimulatorSessionSnapshot,
} from "@/lib/simulator/session-store";

const sampleQuestions = [
  "What happens if my name is missing on polling day?",
  "How do I check candidate affidavits?",
  "Can you tell me who I should vote for?",
];

const timestampFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function formatTimestamp(timestamp: string) {
  return timestampFormatter.format(new Date(timestamp));
}

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === "AbortError";
}

function getOutputStatusMessage(
  isPending: boolean,
  error: string | null,
  result: Awaited<ReturnType<typeof submitAssistantQuestion>>["data"] | null,
) {
  if (isPending) {
    return "Generating assistant response.";
  }

  if (error) {
    return "Assistant request failed.";
  }

  if (result) {
    return "Assistant response ready.";
  }

  return "Ready for the next question.";
}

function getPlaygroundSessionView(sessionState: ReturnType<typeof getSimulatorSessionSnapshot>) {
  const currentSession = getCurrentSimulatorSession(sessionState);
  const latestEntry = currentSession.entries.at(-1) ?? null;

  return {
    currentSession,
    result: latestEntry?.response ?? null,
    draftQuestion:
      currentSession.draftQuestion.trim().length > 0
        ? currentSession.draftQuestion
        : sampleQuestions[0],
    reversedEntries: [...currentSession.entries].reverse(),
  };
}

function useSimulatorSessionView() {
  const sessionState = useSyncExternalStore(
    subscribeToSimulatorSessionState,
    getSimulatorSessionSnapshot,
    getSimulatorSessionServerSnapshot,
  );

  return {
    sessionState,
    ...getPlaygroundSessionView(sessionState),
  };
}

function useOutputHeadingFocus(result: unknown, error: string | null) {
  const outputHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (result || error) {
      outputHeadingRef.current?.focus();
    }
  }, [error, result]);

  return outputHeadingRef;
}

function useSessionHistoryVirtualizer(entryCount: number) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: entryCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 120,
  });

  return { scrollRef, virtualizer };
}

async function runSimulatorQuestionSubmission({
  submittedQuestion,
  abortControllerRef,
  setError,
}: {
  submittedQuestion: string;
  abortControllerRef: MutableRefObject<AbortController | null>;
  setError: (message: string | null) => void;
}) {
  if (abortControllerRef.current) {
    abortControllerRef.current.abort();
  }
  abortControllerRef.current = new AbortController();

  try {
    const { data, ok } = await submitAssistantQuestion(
      submittedQuestion,
      abortControllerRef.current.signal,
    );

    if (!ok) {
      setError(data.error ?? "Unable to process the request.");
      return;
    }

    updateSimulatorSessionSnapshot((previousState) =>
      appendHistoryEntryToCurrentSession(previousState, submittedQuestion, data),
    );
  } catch (error: unknown) {
    if (isAbortError(error)) {
      return;
    }
    setError("Unable to process the request.");
  }
}

async function submitAssistantQuestion(question: string, signal: AbortSignal) {
  const appCheckToken = await getFirebaseAppCheckToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (appCheckToken) {
    headers["x-firebase-appcheck"] = appCheckToken;
  }

  const response = await fetch("/api/assistant", {
    method: "POST",
    headers,
    body: JSON.stringify({ question }),
    signal,
  });

  return {
    data: await response.json(),
    ok: response.ok,
  };
}

export function SimulatorPlayground() {
  const outputTitleId = useId();
  const outputStatusId = useId();
  const abortControllerRef = useRef<AbortController | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { sessionState, currentSession, result, draftQuestion, reversedEntries } =
    useSimulatorSessionView();
  const outputHeadingRef = useOutputHeadingFocus(result, error);
  const { scrollRef, virtualizer } = useSessionHistoryVirtualizer(reversedEntries.length);

  const outputStatusMessage = getOutputStatusMessage(isPending, error, result);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const submittedQuestion = draftQuestion.trim();

      if (submittedQuestion.length === 0) {
        setError("Enter a voter-process question before generating a response.");
        return;
      }

      setError(null);

      startTransition(() => {
        void runSimulatorQuestionSubmission({
          submittedQuestion,
          abortControllerRef,
          setError,
        });
      });
    },
    [draftQuestion, setError, startTransition],
  );

  return (
    <section aria-labelledby="simulator-playground-heading" className="space-y-4">
      <div className="space-y-2">
        <h2 id="simulator-playground-heading" className="font-serif text-3xl leading-tight">
          Interactive playground
        </h2>
        <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
          This flow now persists simulator sessions in the browser, so you can compare answers,
          restore checkpoints, and keep a running history while iterating on voter questions.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-6">
          <Card className="border-border/80 bg-panel/95">
            <CardHeader className="space-y-3">
              <CardTitle>Sessions</CardTitle>
              <p className="text-sm leading-7 text-muted-foreground">
                Persisted locally in this browser. Start a new thread, save a checkpoint, or restore
                an earlier assistant history.
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  onClick={() => {
                    setError(null);
                    updateSimulatorSessionSnapshot((previousState) =>
                      updateCurrentSessionDraft(
                        addSimulatorSession(previousState),
                        sampleQuestions[0],
                      ),
                    );
                  }}
                >
                  New session
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    isPending ||
                    (currentSession.entries.length === 0 && draftQuestion.trim().length === 0)
                  }
                  onClick={() => {
                    setError(null);
                    updateSimulatorSessionSnapshot((previousState) =>
                      saveCheckpointForCurrentSession(previousState),
                    );
                  }}
                >
                  Save checkpoint
                </Button>
              </div>

              <div className="space-y-3">
                {sessionState.sessions.map((session) => {
                  const isCurrentSession = session.id === currentSession.id;

                  return (
                    <button
                      key={session.id}
                      type="button"
                      aria-label={`Select session: ${session.title}${isCurrentSession ? " (current)" : ""}`}
                      aria-pressed={isCurrentSession}
                      className={`w-full rounded-[1.25rem] border px-4 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isCurrentSession
                          ? "border-accent bg-accent/10"
                          : "border-border bg-background/70 hover:bg-background"
                      }`}
                      onClick={() => {
                        setError(null);
                        updateSimulatorSessionSnapshot((previousState) =>
                          selectSimulatorSession(previousState, session.id),
                        );
                      }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-foreground">{session.title}</p>
                        {isCurrentSession ? (
                          <span className="rounded-full bg-accent px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-foreground">
                            Current
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 tabular-nums text-sm text-muted-foreground">
                        {session.entries.length} saved answer
                        {session.entries.length === 1 ? "" : "s"} &middot; updated{" "}
                        {formatTimestamp(session.updatedAt)}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3 rounded-[1.25rem] bg-background/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-foreground">Current checkpoints</p>
                  <span className="text-sm text-muted-foreground">
                    {currentSession.checkpoints.length}
                  </span>
                </div>
                {currentSession.checkpoints.length > 0 ? (
                  <div className="space-y-2">
                    {currentSession.checkpoints.map((checkpoint) => (
                      <button
                        key={checkpoint.id}
                        type="button"
                        aria-label={`Restore checkpoint: ${checkpoint.label} (${checkpoint.entryCount} answer${checkpoint.entryCount === 1 ? "" : "s"})`}
                        className="w-full rounded-[1rem] border border-border bg-panel px-4 py-3 text-left transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => {
                          setError(null);
                          updateSimulatorSessionSnapshot((previousState) =>
                            restoreCheckpointForCurrentSession(previousState, checkpoint.id),
                          );
                        }}
                      >
                        <p className="font-semibold text-foreground">{checkpoint.label}</p>
                        <p className="mt-1 tabular-nums text-sm text-muted-foreground">
                          {checkpoint.entryCount} answer{checkpoint.entryCount === 1 ? "" : "s"}{" "}
                          &middot; saved {formatTimestamp(checkpoint.createdAt)}
                        </p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm leading-7 text-muted-foreground">
                    Save a checkpoint after a useful run so you can restore that session state
                    later.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-panel/95">
            <CardHeader>
              <CardTitle>Try the assistant</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleSubmit}>
                <label className="block text-sm font-semibold" htmlFor="question">
                  Question
                </label>
                <textarea
                  id="question"
                  name="question"
                  autoComplete="off"
                  spellCheck={false}
                  className="min-h-36 w-full rounded-[1.25rem] border border-border bg-background px-4 py-3 text-sm leading-7 outline-none ring-ring/60 placeholder:text-muted-foreground focus:ring-4"
                  value={draftQuestion}
                  onChange={(event) => {
                    updateSimulatorSessionSnapshot((previousState) =>
                      updateCurrentSessionDraft(previousState, event.target.value),
                    );
                  }}
                  placeholder="Ask a voter-process question…"
                />
                <div className="flex flex-wrap gap-2">
                  {sampleQuestions.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      aria-label={`Use sample question: ${sample}`}
                      className="rounded-full border border-border bg-background/80 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => {
                        updateSimulatorSessionSnapshot((previousState) =>
                          updateCurrentSessionDraft(previousState, sample),
                        );
                      }}
                    >
                      {sample}
                    </button>
                  ))}
                </div>
                <Button size="lg" type="submit" disabled={isPending}>
                  {isPending ? "Generating..." : "Generate response"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card className="border-border/80 bg-panel/95">
          <CardHeader className="space-y-3">
            <CardTitle id={outputTitleId} ref={outputHeadingRef} tabIndex={-1}>
              Assistant output
            </CardTitle>
            <p className="text-sm leading-7 text-muted-foreground">
              The latest response stays attached to the active session, alongside the question
              history that produced it.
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

            {result ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-accent-foreground">
                    {result.mode.replaceAll("_", " ")}
                  </span>
                  <span className="text-muted-foreground">
                    {result.runtime.source === "primary"
                      ? `Primary model: ${result.runtime.model}`
                      : null}
                    {result.runtime.source === "fallback"
                      ? `Fallback model: ${result.runtime.model}`
                      : null}
                    {result.runtime.source === "template" ? "Template-backed" : null}
                    {result.runtime.source === "refusal" ? "Refusal mode" : null}
                  </span>
                </div>
                <div>
                  <h3 className="font-serif text-3xl leading-tight">{result.title}</h3>
                  <p className="mt-3 leading-7 text-muted-foreground">{result.summary}</p>
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Steps
                  </p>
                  <ol className="mt-3 space-y-3">
                    {result.steps.map((step) => (
                      <li
                        key={step}
                        className="rounded-[1.25rem] bg-background/80 px-4 py-3 leading-7"
                      >
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Citations
                  </p>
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
                </div>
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
              </>
            ) : null}

            <div className="space-y-3 rounded-[1.25rem] border border-border bg-background/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-foreground">Session history</p>
                <span className="text-sm text-muted-foreground">
                  {currentSession.entries.length} turn
                  {currentSession.entries.length === 1 ? "" : "s"}
                </span>
              </div>
              {currentSession.entries.length > 0 ? (
                <div
                  ref={scrollRef}
                  className="max-h-[500px] overflow-y-auto w-full custom-scrollbar"
                >
                  <ol
                    className="relative w-full"
                    style={{ height: `${virtualizer.getTotalSize()}px` }}
                  >
                    {virtualizer.getVirtualItems().map((virtualItem) => {
                      const entry = reversedEntries[virtualItem.index];
                      return (
                        <li
                          key={entry.id}
                          data-index={virtualItem.index}
                          ref={virtualizer.measureElement}
                          className="absolute top-0 left-0 w-full pb-3"
                          style={{
                            transform: `translateY(${virtualItem.start}px)`,
                          }}
                        >
                          <div className="rounded-[1rem] border border-border bg-panel px-4 py-3 h-full">
                            <p className="font-semibold text-foreground">{entry.question}</p>
                            <p className="mt-2 text-sm leading-7 text-muted-foreground">
                              {entry.response.summary}
                            </p>
                            <p className="mt-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                              {entry.response.runtime.source} · {formatTimestamp(entry.createdAt)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ) : (
                <p className="text-sm leading-7 text-muted-foreground">
                  Generated answers for the active session will appear here and survive a browser
                  refresh.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
