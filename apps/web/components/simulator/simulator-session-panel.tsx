import { useId } from "react";
import { Plus, RotateCcw, Save, ShieldCheck, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  addSimulatorSession,
  clearSimulatorSessionHistory,
  deleteCheckpointForCurrentSession,
  deleteSimulatorSession,
  restoreCheckpointForCurrentSession,
  saveCheckpointForCurrentSession,
  selectSimulatorSession,
  updateCurrentSessionDraft,
  updateSimulatorSessionPersistence,
  updateSimulatorSessionSnapshot,
  type SimulatorSession,
  type SimulatorSessionState,
} from "@/lib/simulator/session-store";

import { formatTimestamp, sampleQuestions } from "./simulator-utils";

export function SimulatorSessionPanel({
  currentSession,
  draftQuestion,
  isPending,
  isPersistenceEnabled,
  onClearError,
  sessionState,
}: {
  currentSession: SimulatorSession;
  draftQuestion: string;
  isPending: boolean;
  isPersistenceEnabled: boolean;
  onClearError: () => void;
  sessionState: SimulatorSessionState;
}) {
  const privacyCopyId = useId();

  return (
    <Card className="border-border/80 bg-panel/95">
      <CardHeader className="space-y-3">
        <CardTitle>Sessions</CardTitle>
        <p className="text-sm leading-7 text-muted-foreground">
          Start a new thread, save a checkpoint, restore earlier assistant history, or remove local
          records you no longer need.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={() => {
              onClearError();
              updateSimulatorSessionSnapshot((previousState) =>
                updateCurrentSessionDraft(addSimulatorSession(previousState), sampleQuestions[0]),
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
              onClearError();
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
                checkpoints for up to 30 days. The simulator does not create an account profile or
                server-side simulator history; only questions you submit are sent to generate
                answers.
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
              onClearError();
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
                    onClearError();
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
                    onClearError();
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
                      onClearError();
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
                        onClearError();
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
                        onClearError();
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
              Save a checkpoint after a useful run so you can restore that session state later.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
