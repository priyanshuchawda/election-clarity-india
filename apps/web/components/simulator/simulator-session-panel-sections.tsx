import { RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import type { SimulatorSession } from "@/lib/simulator/session-store";

import { formatTimestamp } from "./simulator-utils";

type SessionCheckpoint = SimulatorSession["checkpoints"][number];

export function SimulatorSessionPrivacyControls({
  isPending,
  isPersistenceEnabled,
  onClearHistory,
  onPersistenceChange,
}: {
  isPending: boolean;
  isPersistenceEnabled: boolean;
  onClearHistory: () => void;
  onPersistenceChange: (enabled: boolean) => void;
}) {
  const privacyCopyId = useId();

  return (
    <div className="space-y-4 rounded-[1.25rem] border border-border bg-background/70 p-4">
      <div className="flex items-start gap-3">
        <ShieldCheck aria-hidden="true" className="mt-1 shrink-0 text-accent" size={18} />
        <div className="space-y-2">
          <p className="font-semibold text-foreground">Local history privacy</p>
          <p id={privacyCopyId} className="text-sm leading-7 text-muted-foreground">
            This browser stores session titles, draft questions, assistant answers, and checkpoints
            for up to 30 days. The simulator does not create an account profile or server-side
            simulator history; only questions you submit are sent to generate answers.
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
            onPersistenceChange(event.currentTarget.checked);
          }}
        />
        <span>Persist simulator history on this device</span>
      </label>
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        className="border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-200 dark:hover:bg-red-950/30"
        onClick={onClearHistory}
      >
        <Trash2 aria-hidden="true" size={16} />
        Clear all history
      </Button>
    </div>
  );
}

export function SimulatorSessionList({
  currentSessionId,
  isPending,
  onDeleteSession,
  onSelectSession,
  sessions,
}: {
  currentSessionId: string;
  isPending: boolean;
  onDeleteSession: (sessionId: string) => void;
  onSelectSession: (sessionId: string) => void;
  sessions: SimulatorSession[];
}) {
  return (
    <div className="space-y-3">
      {sessions.map((session) => {
        const isCurrentSession = session.id === currentSessionId;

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
                onSelectSession(session.id);
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 break-words font-semibold text-foreground">{session.title}</p>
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
                onDeleteSession(session.id);
              }}
            >
              <Trash2 aria-hidden="true" size={16} />
            </Button>
          </div>
        );
      })}
    </div>
  );
}

export function SimulatorCheckpointList({
  checkpoints,
  isPending,
  onDeleteCheckpoint,
  onRestoreCheckpoint,
}: {
  checkpoints: SessionCheckpoint[];
  isPending: boolean;
  onDeleteCheckpoint: (checkpointId: string) => void;
  onRestoreCheckpoint: (checkpointId: string) => void;
}) {
  return (
    <div className="space-y-3 rounded-[1.25rem] bg-background/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-foreground">Current checkpoints</p>
        <span className="text-sm text-muted-foreground">{checkpoints.length}</span>
      </div>
      {checkpoints.length > 0 ? (
        <div className="space-y-2">
          {checkpoints.map((checkpoint) => (
            <SimulatorCheckpointRow
              key={checkpoint.id}
              checkpoint={checkpoint}
              isPending={isPending}
              onDeleteCheckpoint={onDeleteCheckpoint}
              onRestoreCheckpoint={onRestoreCheckpoint}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm leading-7 text-muted-foreground">
          Save a checkpoint after a useful run so you can restore that session state later.
        </p>
      )}
    </div>
  );
}

function SimulatorCheckpointRow({
  checkpoint,
  isPending,
  onDeleteCheckpoint,
  onRestoreCheckpoint,
}: {
  checkpoint: SessionCheckpoint;
  isPending: boolean;
  onDeleteCheckpoint: (checkpointId: string) => void;
  onRestoreCheckpoint: (checkpointId: string) => void;
}) {
  const answerLabel = `${checkpoint.entryCount} answer${checkpoint.entryCount === 1 ? "" : "s"}`;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[1rem] border border-border bg-panel p-3">
      <button
        type="button"
        aria-label={`Restore checkpoint: ${checkpoint.label} (${answerLabel})`}
        className="min-w-0 flex-1 rounded-[0.75rem] px-1 py-1 text-left transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => {
          onRestoreCheckpoint(checkpoint.id);
        }}
      >
        <p className="font-semibold text-foreground">{checkpoint.label}</p>
        <p className="mt-1 tabular-nums text-sm text-muted-foreground">
          {answerLabel} &middot; saved {formatTimestamp(checkpoint.createdAt)}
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
            onRestoreCheckpoint(checkpoint.id);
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
            onDeleteCheckpoint(checkpoint.id);
          }}
        >
          <Trash2 aria-hidden="true" size={16} />
        </Button>
      </div>
    </div>
  );
}
