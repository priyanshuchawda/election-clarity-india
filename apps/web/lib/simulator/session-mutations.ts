import { normalizeSessionTitle } from "./session-sanitizers";
import type {
  SimulatorHistoryEntry,
  SimulatorSession,
  SimulatorSessionCheckpoint,
  SimulatorSessionState,
} from "./session-types";
import type { AssistantResponse } from "@/lib/assistant/contracts";

function nowIso() {
  return new Date().toISOString();
}

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function cloneEntries(entries: SimulatorHistoryEntry[]) {
  return entries.map((entry) => ({
    ...entry,
    response: {
      ...entry.response,
      steps: [...entry.response.steps],
      citations: entry.response.citations.map((citation) => ({ ...citation })),
      runtime: {
        ...entry.response.runtime,
        attemptedModels: [...entry.response.runtime.attemptedModels],
      },
    },
  }));
}

function createEmptySession(index: number): SimulatorSession {
  const timestamp = nowIso();

  return {
    id: createId("session"),
    title: `Session ${index}`,
    draftQuestion: "",
    entries: [],
    checkpoints: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function getSessionIndex(state: SimulatorSessionState, sessionId: string) {
  return state.sessions.findIndex((session) => session.id === sessionId);
}

export function ensureCurrentSession(state: SimulatorSessionState): SimulatorSessionState {
  if (state.sessions.length === 0) {
    return createInitialSimulatorSessionState();
  }

  const currentExists = state.sessions.some((session) => session.id === state.currentSessionId);

  if (currentExists) {
    return state;
  }

  return {
    ...state,
    currentSessionId: state.sessions[0].id,
  };
}

export function buildSessionTitle(question: string, sessionIndex: number) {
  return normalizeSessionTitle(question, sessionIndex);
}

export function createInitialSimulatorSessionState(): SimulatorSessionState {
  const firstSession = createEmptySession(1);

  return {
    currentSessionId: firstSession.id,
    sessions: [firstSession],
  };
}

export function getCurrentSimulatorSession(state: SimulatorSessionState): SimulatorSession {
  return (
    state.sessions.find((session) => session.id === state.currentSessionId) ?? state.sessions[0]
  );
}

export function updateCurrentSessionDraft(
  state: SimulatorSessionState,
  draftQuestion: string,
): SimulatorSessionState {
  const index = getSessionIndex(state, state.currentSessionId);

  if (index === -1) {
    return state;
  }

  const nextSessions = [...state.sessions];
  const current = nextSessions[index];

  nextSessions[index] = {
    ...current,
    draftQuestion,
    updatedAt: nowIso(),
  };

  return {
    ...state,
    sessions: nextSessions,
  };
}

export function appendHistoryEntryToCurrentSession(
  state: SimulatorSessionState,
  question: string,
  response: AssistantResponse,
): SimulatorSessionState {
  const index = getSessionIndex(state, state.currentSessionId);

  if (index === -1) {
    return state;
  }

  const timestamp = nowIso();
  const entry: SimulatorHistoryEntry = {
    id: createId("entry"),
    question,
    response,
    createdAt: timestamp,
  };

  const nextSessions = [...state.sessions];
  const current = nextSessions[index];
  const shouldSetTitle = current.entries.length === 0;

  nextSessions[index] = {
    ...current,
    title: shouldSetTitle ? buildSessionTitle(question, index + 1) : current.title,
    entries: [...current.entries, entry],
    updatedAt: timestamp,
  };

  return {
    ...state,
    sessions: nextSessions,
  };
}

export function addSimulatorSession(state: SimulatorSessionState): SimulatorSessionState {
  const newSession = createEmptySession(state.sessions.length + 1);

  return {
    currentSessionId: newSession.id,
    sessions: [...state.sessions, newSession],
  };
}

export function selectSimulatorSession(
  state: SimulatorSessionState,
  sessionId: string,
): SimulatorSessionState {
  if (!state.sessions.some((session) => session.id === sessionId)) {
    return state;
  }

  return {
    ...state,
    currentSessionId: sessionId,
  };
}

export function clearSimulatorSessionHistory(): SimulatorSessionState {
  return createInitialSimulatorSessionState();
}

export function deleteSimulatorSession(
  state: SimulatorSessionState,
  sessionId: string,
): SimulatorSessionState {
  const nextSessions = state.sessions.filter((session) => session.id !== sessionId);

  if (nextSessions.length === 0) {
    return createInitialSimulatorSessionState();
  }

  return ensureCurrentSession({
    currentSessionId:
      state.currentSessionId === sessionId ? (nextSessions[0]?.id ?? "") : state.currentSessionId,
    sessions: nextSessions,
  });
}

export function deleteCheckpointForCurrentSession(
  state: SimulatorSessionState,
  checkpointId: string,
): SimulatorSessionState {
  const index = getSessionIndex(state, state.currentSessionId);

  if (index === -1) {
    return state;
  }

  const nextSessions = [...state.sessions];
  const current = nextSessions[index];
  const nextCheckpoints = current.checkpoints.filter(
    (checkpoint) => checkpoint.id !== checkpointId,
  );

  if (nextCheckpoints.length === current.checkpoints.length) {
    return state;
  }

  nextSessions[index] = {
    ...current,
    checkpoints: nextCheckpoints,
    updatedAt: nowIso(),
  };

  return {
    ...state,
    sessions: nextSessions,
  };
}

export function saveCheckpointForCurrentSession(
  state: SimulatorSessionState,
): SimulatorSessionState {
  const index = getSessionIndex(state, state.currentSessionId);

  if (index === -1) {
    return state;
  }

  const nextSessions = [...state.sessions];
  const current = nextSessions[index];
  const timestamp = nowIso();
  const checkpoint: SimulatorSessionCheckpoint = {
    id: createId("checkpoint"),
    label: `Checkpoint ${current.checkpoints.length + 1}`,
    createdAt: timestamp,
    entryCount: current.entries.length,
    entries: cloneEntries(current.entries),
    draftQuestion: current.draftQuestion,
  };

  nextSessions[index] = {
    ...current,
    checkpoints: [...current.checkpoints, checkpoint],
    updatedAt: timestamp,
  };

  return {
    ...state,
    sessions: nextSessions,
  };
}

export function restoreCheckpointForCurrentSession(
  state: SimulatorSessionState,
  checkpointId: string,
): SimulatorSessionState {
  const index = getSessionIndex(state, state.currentSessionId);

  if (index === -1) {
    return state;
  }

  const nextSessions = [...state.sessions];
  const current = nextSessions[index];
  const checkpoint = current.checkpoints.find((item) => item.id === checkpointId);

  if (!checkpoint) {
    return state;
  }

  nextSessions[index] = {
    ...current,
    entries: cloneEntries(checkpoint.entries),
    draftQuestion: checkpoint.draftQuestion,
    updatedAt: nowIso(),
  };

  return {
    ...state,
    sessions: nextSessions,
  };
}
