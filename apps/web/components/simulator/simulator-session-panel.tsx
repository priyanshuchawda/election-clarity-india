import { Plus, Save } from "lucide-react";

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

import {
  SimulatorCheckpointList,
  SimulatorSessionList,
  SimulatorSessionPrivacyControls,
} from "./simulator-session-panel-sections";
import { sampleQuestions } from "./simulator-utils";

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
  const handleNewSession = () => {
    onClearError();
    updateSimulatorSessionSnapshot((previousState) =>
      updateCurrentSessionDraft(addSimulatorSession(previousState), sampleQuestions[0]),
    );
  };

  const handleSaveCheckpoint = () => {
    onClearError();
    updateSimulatorSessionSnapshot((previousState) =>
      saveCheckpointForCurrentSession(previousState),
    );
  };

  const handleClearHistory = () => {
    onClearError();
    updateSimulatorSessionSnapshot(() => clearSimulatorSessionHistory());
  };

  const handleSelectSession = (sessionId: string) => {
    onClearError();
    updateSimulatorSessionSnapshot((previousState) =>
      selectSimulatorSession(previousState, sessionId),
    );
  };

  const handleDeleteSession = (sessionId: string) => {
    onClearError();
    updateSimulatorSessionSnapshot((previousState) =>
      deleteSimulatorSession(previousState, sessionId),
    );
  };

  const handleRestoreCheckpoint = (checkpointId: string) => {
    onClearError();
    updateSimulatorSessionSnapshot((previousState) =>
      restoreCheckpointForCurrentSession(previousState, checkpointId),
    );
  };

  const handleDeleteCheckpoint = (checkpointId: string) => {
    onClearError();
    updateSimulatorSessionSnapshot((previousState) =>
      deleteCheckpointForCurrentSession(previousState, checkpointId),
    );
  };

  const hasCheckpointableState =
    currentSession.entries.length > 0 || draftQuestion.trim().length > 0;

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
          <Button type="button" onClick={handleNewSession}>
            <Plus aria-hidden="true" size={16} />
            New session
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isPending || !hasCheckpointableState}
            onClick={handleSaveCheckpoint}
          >
            <Save aria-hidden="true" size={16} />
            Save checkpoint
          </Button>
        </div>

        <SimulatorSessionPrivacyControls
          isPending={isPending}
          isPersistenceEnabled={isPersistenceEnabled}
          onClearHistory={handleClearHistory}
          onPersistenceChange={updateSimulatorSessionPersistence}
        />

        <SimulatorSessionList
          currentSessionId={currentSession.id}
          isPending={isPending}
          onDeleteSession={handleDeleteSession}
          onSelectSession={handleSelectSession}
          sessions={sessionState.sessions}
        />

        <SimulatorCheckpointList
          checkpoints={currentSession.checkpoints}
          isPending={isPending}
          onDeleteCheckpoint={handleDeleteCheckpoint}
          onRestoreCheckpoint={handleRestoreCheckpoint}
        />
      </CardContent>
    </Card>
  );
}
