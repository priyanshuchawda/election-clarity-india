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
import { Plus, RotateCcw, Save, ShieldCheck, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LanguageSelector } from "@/components/translation/language-selector";
import type {
  AssistantGroundingMetadata,
  AssistantRequest,
  AssistantResponse,
} from "@/lib/ai/types";
import { getFirebaseAppCheckToken } from "@/lib/firebase/app-check";
import {
  addSimulatorSession,
  appendHistoryEntryToCurrentSession,
  clearSimulatorSessionHistory,
  deleteCheckpointForCurrentSession,
  deleteSimulatorSession,
  getCurrentSimulatorSession,
  getSimulatorSessionPersistenceServerSnapshot,
  getSimulatorSessionPersistenceSnapshot,
  getSimulatorSessionServerSnapshot,
  getSimulatorSessionSnapshot,
  restoreCheckpointForCurrentSession,
  saveCheckpointForCurrentSession,
  selectSimulatorSession,
  subscribeToSimulatorSessionState,
  updateSimulatorSessionPersistence,
  updateCurrentSessionDraft,
  updateSimulatorSessionSnapshot,
} from "@/lib/simulator/session-store";

const sampleQuestions = [
  "What happens if my name is missing on polling day?",
  "How do I check candidate affidavits?",
  "Can you tell me who I should vote for?",
];

const answerLanguageOptions = ["English", "Hindi", "Bengali", "Tamil", "Telugu", "Marathi"];

const accessibilityPreferenceOptions = [
  {
    id: "plain-language",
    label: "Plain language",
    value: "plain language",
  },
  {
    id: "screen-reader",
    label: "Screen reader friendly",
    value: "screen reader",
  },
];

type SimulatorAnswerPreferences = {
  language: string;
  accessibilityNeeds: string[];
};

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

function formatPreferenceStatus(preferences: SimulatorAnswerPreferences) {
  const accessibilityCopy =
    preferences.accessibilityNeeds.length > 0
      ? preferences.accessibilityNeeds.join(", ")
      : "standard layout";

  return `Selected answer preferences: ${preferences.language}; ${accessibilityCopy}.`;
}

function formatAssistantResponseForTranslation(response: AssistantResponse) {
  return [
    response.title,
    response.summary,
    "Steps:",
    ...response.steps.map((step, index) => `${index + 1}. ${step}`),
    "Safety notice:",
    response.safetyNotice,
    `Last updated: ${response.lastUpdated}`,
  ].join("\n");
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

function formatGroundingStatus(status: AssistantGroundingMetadata["status"]) {
  return status.replaceAll("_", " ");
}

function getGroundingStatusCopy(status: AssistantGroundingMetadata["status"]) {
  switch (status) {
    case "applied":
      return "Google Places navigation is attached to an official destination record.";
    case "unavailable":
      return "Google Places could not return a verified navigation result right now.";
    case "invalid_input":
      return "The official destination record could not be validated for navigation.";
    case "not_configured":
      return "Google Places is not configured in this environment.";
    case "not_allowed":
      return "Maps lookup was not allowed because no official destination record established the civic place.";
  }
}

function GroundingPanel({ grounding }: { grounding: AssistantGroundingMetadata }) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-4 rounded-[1.25rem] border border-border bg-background/80 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 id={headingId} className="font-semibold text-foreground">
          Grounding status
        </h4>
        <span className="rounded-full border border-border bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {formatGroundingStatus(grounding.status)}
        </span>
      </div>
      <p className="leading-7 text-muted-foreground">{getGroundingStatusCopy(grounding.status)}</p>
      {grounding.officialSource ? (
        <dl className="grid gap-3 rounded-[1rem] border border-border bg-panel/70 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Official source
            </dt>
            <dd className="mt-1">
              <a
                className="font-semibold text-accent underline-offset-4 hover:underline"
                href={grounding.officialSource.url}
                target="_blank"
                rel="noreferrer"
              >
                {grounding.officialSource.label}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Official destination
            </dt>
            <dd className="mt-1 text-muted-foreground">
              {grounding.officialSource.destinationLabel}
              <br />
              {grounding.officialSource.destinationAddress}
            </dd>
          </div>
        </dl>
      ) : null}
      {grounding.place ? (
        <dl className="grid gap-3 rounded-[1rem] border border-border bg-panel/70 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Google result
            </dt>
            <dd className="mt-1 text-muted-foreground">
              {grounding.place.displayName}
              <br />
              {grounding.place.formattedAddress}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Navigation
            </dt>
            <dd className="mt-1">
              <a
                className="font-semibold text-accent underline-offset-4 hover:underline"
                href={grounding.place.googleMapsUri}
                target="_blank"
                rel="noreferrer"
              >
                Open navigation in Google Maps
              </a>
            </dd>
          </div>
        </dl>
      ) : null}
      <p className="text-xs leading-6 text-muted-foreground">
        Google Maps is navigation-only. The official source above remains the civic authority.
      </p>
    </section>
  );
}

function formatSourceConfidenceStatus(
  status: NonNullable<AssistantResponse["sourceConfidence"]>["status"],
) {
  return status.replaceAll("_", " ");
}

function SourceConfidencePanel({
  sourceConfidence,
}: {
  sourceConfidence: NonNullable<AssistantResponse["sourceConfidence"]>;
}) {
  return (
    <section
      aria-label="Source confidence"
      className="mt-4 rounded-[1.25rem] border border-border bg-background/80 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-semibold text-foreground">{sourceConfidence.label}</h4>
        <span className="rounded-full border border-border bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {formatSourceConfidenceStatus(sourceConfidence.status)}
        </span>
      </div>
      <p className="mt-3 leading-7 text-muted-foreground">{sourceConfidence.detail}</p>
      {sourceConfidence.checkedAt ? (
        <p className="mt-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
          Checked {sourceConfidence.checkedAt}
        </p>
      ) : null}
    </section>
  );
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

async function runSimulatorQuestionSubmission({
  submittedQuestion,
  preferences,
  abortControllerRef,
  setError,
}: {
  submittedQuestion: string;
  preferences: SimulatorAnswerPreferences;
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
      preferences,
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

function buildSimulatorAssistantRequest(
  question: string,
  preferences: SimulatorAnswerPreferences,
): AssistantRequest {
  const userConstraints: NonNullable<AssistantRequest["userConstraints"]> = {
    language: preferences.language,
    responseStyle: preferences.accessibilityNeeds.includes("plain language")
      ? "concise"
      : "standard",
  };

  if (preferences.accessibilityNeeds.length > 0) {
    userConstraints.accessibilityNeeds = preferences.accessibilityNeeds;
  }

  return {
    contractVersion: "2",
    question,
    userConstraints,
  };
}

async function submitAssistantQuestion(
  question: string,
  preferences: SimulatorAnswerPreferences,
  signal: AbortSignal,
) {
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
    body: JSON.stringify(buildSimulatorAssistantRequest(question, preferences)),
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
  const preferenceStatusId = useId();
  const privacyCopyId = useId();
  const abortControllerRef = useRef<AbortController | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answerPreferences, setAnswerPreferences] = useState<SimulatorAnswerPreferences>({
    language: "English",
    accessibilityNeeds: [],
  });
  const [isPending, startTransition] = useTransition();
  const { sessionState, currentSession, result, draftQuestion, reversedEntries } =
    useSimulatorSessionView();
  const isPersistenceEnabled = useSyncExternalStore(
    subscribeToSimulatorSessionState,
    getSimulatorSessionPersistenceSnapshot,
    getSimulatorSessionPersistenceServerSnapshot,
  );
  const outputHeadingRef = useOutputHeadingFocus(result, error);

  const outputStatusMessage = getOutputStatusMessage(isPending, error, result);
  const preferenceStatusMessage = formatPreferenceStatus(answerPreferences);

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
          preferences: answerPreferences,
          abortControllerRef,
          setError,
        });
      });
    },
    [answerPreferences, draftQuestion, setError, startTransition],
  );

  function toggleAccessibilityPreference(value: string, isChecked: boolean) {
    setAnswerPreferences((previousPreferences) => {
      const accessibilityNeeds = isChecked
        ? Array.from(new Set([...previousPreferences.accessibilityNeeds, value]))
        : previousPreferences.accessibilityNeeds.filter((need) => need !== value);

      return {
        ...previousPreferences,
        accessibilityNeeds,
      };
    });
  }

  return (
    <section aria-labelledby="simulator-playground-heading" className="space-y-4">
      <div className="space-y-2">
        <h2 id="simulator-playground-heading" className="font-serif text-3xl leading-tight">
          Interactive playground
        </h2>
        <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
          This flow can keep simulator sessions in this browser, so you can compare answers, restore
          checkpoints, and manage local history while iterating on voter questions.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-6">
          <Card className="border-border/80 bg-panel/95">
            <CardHeader className="space-y-3">
              <CardTitle>Sessions</CardTitle>
              <p className="text-sm leading-7 text-muted-foreground">
                Start a new thread, save a checkpoint, restore earlier assistant history, or remove
                local records you no longer need.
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
                  <Plus aria-hidden="true" size={16} />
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
                  <Save aria-hidden="true" size={16} />
                  Save checkpoint
                </Button>
              </div>

              <div className="space-y-4 rounded-[1.25rem] border border-border bg-background/70 p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck aria-hidden="true" className="mt-1 shrink-0 text-accent" size={18} />
                  <div className="space-y-2">
                    <p className="font-semibold text-foreground">Local history privacy</p>
                    <p id={privacyCopyId} className="text-sm leading-7 text-muted-foreground">
                      This browser stores session titles, draft questions, assistant answers, and
                      checkpoints for up to 30 days. The simulator does not create an account
                      profile or server-side simulator history; only questions you submit are sent
                      to generate answers.
                    </p>
                  </div>
                </div>
                <label className="flex items-start gap-3 text-sm font-semibold text-foreground">
                  <input
                    type="checkbox"
                    checked={isPersistenceEnabled}
                    aria-describedby={privacyCopyId}
                    className="mt-1 size-4 rounded border-border accent-[hsl(var(--accent))]"
                    onChange={(event) => {
                      updateSimulatorSessionPersistence(event.currentTarget.checked);
                    }}
                  />
                  <span>Persist simulator history on this device</span>
                </label>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  className="border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-200 dark:hover:bg-red-950/30"
                  onClick={() => {
                    setError(null);
                    updateSimulatorSessionSnapshot(() => clearSimulatorSessionHistory());
                  }}
                >
                  <Trash2 aria-hidden="true" size={16} />
                  Clear all history
                </Button>
              </div>

              <div className="space-y-3">
                {sessionState.sessions.map((session) => {
                  const isCurrentSession = session.id === currentSession.id;

                  return (
                    <div
                      key={session.id}
                      className={`flex flex-wrap items-center gap-3 rounded-[1.25rem] border p-3 transition-colors ${
                        isCurrentSession
                          ? "border-accent bg-accent/10"
                          : "border-border bg-background/70 hover:bg-background"
                      }`}
                    >
                      <button
                        type="button"
                        aria-label={`Select session: ${session.title}${isCurrentSession ? " (current)" : ""}`}
                        aria-pressed={isCurrentSession}
                        className="min-w-0 flex-1 rounded-[1rem] px-1 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => {
                          setError(null);
                          updateSimulatorSessionSnapshot((previousState) =>
                            selectSimulatorSession(previousState, session.id),
                          );
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="min-w-0 break-words font-semibold text-foreground">
                            {session.title}
                          </p>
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
                      <Button
                        type="button"
                        variant="outline"
                        aria-label={`Delete session: ${session.title}`}
                        disabled={isPending}
                        className="shrink-0 px-3 text-red-700 dark:text-red-200"
                        onClick={() => {
                          setError(null);
                          updateSimulatorSessionSnapshot((previousState) =>
                            deleteSimulatorSession(previousState, session.id),
                          );
                        }}
                      >
                        <Trash2 aria-hidden="true" size={16} />
                      </Button>
                    </div>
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
                      <div
                        key={checkpoint.id}
                        className="flex flex-wrap items-center gap-3 rounded-[1rem] border border-border bg-panel p-3"
                      >
                        <button
                          type="button"
                          aria-label={`Restore checkpoint: ${checkpoint.label} (${checkpoint.entryCount} answer${checkpoint.entryCount === 1 ? "" : "s"})`}
                          className="min-w-0 flex-1 rounded-[0.75rem] px-1 py-1 text-left transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => {
                            setError(null);
                            updateSimulatorSessionSnapshot((previousState) =>
                              restoreCheckpointForCurrentSession(previousState, checkpoint.id),
                            );
                          }}
                        >
                          <p className="font-semibold text-foreground">{checkpoint.label}</p>
                          <p className="mt-1 tabular-nums text-sm text-muted-foreground">
                            {checkpoint.entryCount} answer
                            {checkpoint.entryCount === 1 ? "" : "s"} &middot; saved{" "}
                            {formatTimestamp(checkpoint.createdAt)}
                          </p>
                        </button>
                        <div className="flex shrink-0 gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            aria-label={`Restore checkpoint: ${checkpoint.label}`}
                            disabled={isPending}
                            className="px-3"
                            onClick={() => {
                              setError(null);
                              updateSimulatorSessionSnapshot((previousState) =>
                                restoreCheckpointForCurrentSession(previousState, checkpoint.id),
                              );
                            }}
                          >
                            <RotateCcw aria-hidden="true" size={16} />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            aria-label={`Delete checkpoint: ${checkpoint.label}`}
                            disabled={isPending}
                            className="px-3 text-red-700 dark:text-red-200"
                            onClick={() => {
                              setError(null);
                              updateSimulatorSessionSnapshot((previousState) =>
                                deleteCheckpointForCurrentSession(previousState, checkpoint.id),
                              );
                            }}
                          >
                            <Trash2 aria-hidden="true" size={16} />
                          </Button>
                        </div>
                      </div>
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
                <fieldset
                  className="space-y-4 rounded-[1.25rem] border border-border bg-background/70 p-4"
                  aria-describedby={preferenceStatusId}
                >
                  <legend className="text-sm font-semibold text-foreground">
                    Answer preferences
                  </legend>
                  <label className="block text-sm font-semibold" htmlFor="answer-language">
                    Response language
                    <select
                      id="answer-language"
                      className="mt-2 w-full rounded-[1rem] border border-border bg-panel px-4 py-3 text-base font-normal outline-none ring-ring/60 focus:ring-4"
                      value={answerPreferences.language}
                      onChange={(event) => {
                        setAnswerPreferences((previousPreferences) => ({
                          ...previousPreferences,
                          language: event.target.value,
                        }));
                      }}
                    >
                      {answerLanguageOptions.map((language) => (
                        <option key={language} value={language}>
                          {language}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="space-y-3">
                    {accessibilityPreferenceOptions.map((option) => (
                      <label
                        key={option.id}
                        className="flex items-start gap-3 text-sm font-semibold text-foreground"
                      >
                        <input
                          type="checkbox"
                          className="mt-1 size-4 rounded border-border accent-[hsl(var(--accent))]"
                          checked={answerPreferences.accessibilityNeeds.includes(option.value)}
                          onChange={(event) => {
                            toggleAccessibilityPreference(
                              option.value,
                              event.currentTarget.checked,
                            );
                          }}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                  <p
                    id={preferenceStatusId}
                    aria-live="polite"
                    className="rounded-[1rem] bg-panel px-4 py-3 text-sm leading-7 text-muted-foreground"
                  >
                    {preferenceStatusMessage}
                  </p>
                </fieldset>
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
                            {entry.response.runtime.source} · {formatTimestamp(entry.createdAt)}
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
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
