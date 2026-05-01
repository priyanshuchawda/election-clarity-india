import type { AssistantResponse } from "@/lib/assistant/contracts";

export const simulatorSessionStorageKey = "election-clarity:simulator-session-state:v1";
export const simulatorSessionPersistenceStorageKey =
  "election-clarity:simulator-session-persistence:v1";
export const simulatorSessionRetentionDays = 30;
export const sessionTitleMaxLength = 44;
export const simulatorSessionRetentionMs = simulatorSessionRetentionDays * 24 * 60 * 60 * 1000;
export const simulatorSessionStoredPayloadVersion = 2;

export interface SimulatorHistoryEntry {
  id: string;
  question: string;
  response: AssistantResponse;
  createdAt: string;
}

export interface SimulatorSessionCheckpoint {
  id: string;
  label: string;
  createdAt: string;
  entryCount: number;
  entries: SimulatorHistoryEntry[];
  draftQuestion: string;
}

export interface SimulatorSession {
  id: string;
  title: string;
  draftQuestion: string;
  entries: SimulatorHistoryEntry[];
  checkpoints: SimulatorSessionCheckpoint[];
  createdAt: string;
  updatedAt: string;
}

export interface SimulatorSessionState {
  currentSessionId: string;
  sessions: SimulatorSession[];
}

export type SimulatorSessionUpdater = (
  previousState: SimulatorSessionState,
) => SimulatorSessionState;

export interface StoredSimulatorSessionPayload {
  version: typeof simulatorSessionStoredPayloadVersion;
  savedAt: string;
  state: SimulatorSessionState;
}
