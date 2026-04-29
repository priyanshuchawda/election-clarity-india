import type { AssistantResponse } from "@/lib/assistant/contracts";

export const simulatorSessionStorageKey = "election-clarity:simulator-session-state:v1";
export const simulatorSessionPersistenceStorageKey =
  "election-clarity:simulator-session-persistence:v1";
export const simulatorSessionRetentionDays = 30;

const sessionTitleMaxLength = 44;
const simulatorSessionRetentionMs = simulatorSessionRetentionDays * 24 * 60 * 60 * 1000;
const simulatorSessionStoredPayloadVersion = 2;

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

type SimulatorSessionUpdater = (previousState: SimulatorSessionState) => SimulatorSessionState;

const listeners = new Set<() => void>();

interface StoredSimulatorSessionPayload {
  version: typeof simulatorSessionStoredPayloadVersion;
  savedAt: string;
  state: SimulatorSessionState;
}

function isBrowser() {
  return typeof window !== "undefined";
}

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

function resolveStorage(): Storage | null {
  if (!isBrowser()) {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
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

function normalizeSessionTitle(value: string, fallbackIndex: number) {
  const collapsed = value.trim().replace(/\s+/g, " ");

  if (!collapsed) {
    return `Session ${fallbackIndex}`;
  }

  if (collapsed.length <= sessionTitleMaxLength) {
    return collapsed;
  }

  return `${collapsed.slice(0, sessionTitleMaxLength - 3)}...`;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isCitationRecord(value: unknown) {
  if (!value || typeof value !== "object") {
    return false;
  }

  return (
    typeof Reflect.get(value, "label") === "string" && typeof Reflect.get(value, "url") === "string"
  );
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function hasValidAssistantRuntime(runtime: unknown) {
  const runtimeRecord = asRecord(runtime);
  if (!runtimeRecord) {
    return false;
  }

  return (
    typeof Reflect.get(runtimeRecord, "source") === "string" &&
    isStringArray(Reflect.get(runtimeRecord, "attemptedModels"))
  );
}

function hasAssistantResponseTextFields(value: Record<string, unknown>) {
  return (
    typeof Reflect.get(value, "summary") === "string" &&
    typeof Reflect.get(value, "title") === "string" &&
    typeof Reflect.get(value, "mode") === "string" &&
    typeof Reflect.get(value, "safetyNotice") === "string" &&
    typeof Reflect.get(value, "lastUpdated") === "string" &&
    typeof Reflect.get(value, "usedLiveModel") === "boolean"
  );
}

function hasAssistantResponseCollections(value: Record<string, unknown>) {
  const steps = Reflect.get(value, "steps");
  const citations = Reflect.get(value, "citations");

  return (
    isStringArray(steps) &&
    Array.isArray(citations) &&
    citations.every((citation) => isCitationRecord(citation))
  );
}

function isAssistantResponse(value: unknown): value is AssistantResponse {
  const responseRecord = asRecord(value);
  if (!responseRecord) {
    return false;
  }

  if (!hasAssistantResponseTextFields(responseRecord)) {
    return false;
  }

  if (!hasAssistantResponseCollections(responseRecord)) {
    return false;
  }

  return hasValidAssistantRuntime(Reflect.get(responseRecord, "runtime"));
}

function sanitizeHistoryEntry(value: unknown): SimulatorHistoryEntry | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const id = Reflect.get(value, "id");
  const question = Reflect.get(value, "question");
  const response = Reflect.get(value, "response");
  const createdAt = Reflect.get(value, "createdAt");

  if (
    typeof id !== "string" ||
    typeof question !== "string" ||
    typeof createdAt !== "string" ||
    !isAssistantResponse(response)
  ) {
    return null;
  }

  return {
    id,
    question,
    response,
    createdAt,
  };
}

function sanitizeCheckpoint(value: unknown): SimulatorSessionCheckpoint | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const id = Reflect.get(value, "id");
  const label = Reflect.get(value, "label");
  const createdAt = Reflect.get(value, "createdAt");
  const entryCount = Reflect.get(value, "entryCount");
  const entries = Reflect.get(value, "entries");
  const draftQuestion = Reflect.get(value, "draftQuestion");

  if (
    typeof id !== "string" ||
    typeof label !== "string" ||
    typeof createdAt !== "string" ||
    typeof entryCount !== "number" ||
    typeof draftQuestion !== "string" ||
    !Array.isArray(entries)
  ) {
    return null;
  }

  const normalizedEntries = entries
    .map((entry) => sanitizeHistoryEntry(entry))
    .filter((entry): entry is SimulatorHistoryEntry => entry !== null);

  return {
    id,
    label,
    createdAt,
    entryCount,
    entries: normalizedEntries,
    draftQuestion,
  };
}

function sanitizeSession(value: unknown, fallbackIndex: number): SimulatorSession | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const id = Reflect.get(value, "id");
  const title = Reflect.get(value, "title");
  const draftQuestion = Reflect.get(value, "draftQuestion");
  const entries = Reflect.get(value, "entries");
  const checkpoints = Reflect.get(value, "checkpoints");
  const createdAt = Reflect.get(value, "createdAt");
  const updatedAt = Reflect.get(value, "updatedAt");

  if (
    typeof id !== "string" ||
    typeof title !== "string" ||
    typeof draftQuestion !== "string" ||
    typeof createdAt !== "string" ||
    typeof updatedAt !== "string" ||
    !Array.isArray(entries) ||
    !Array.isArray(checkpoints)
  ) {
    return null;
  }

  const normalizedEntries = entries
    .map((entry) => sanitizeHistoryEntry(entry))
    .filter((entry): entry is SimulatorHistoryEntry => entry !== null);

  const normalizedCheckpoints = checkpoints
    .map((checkpoint) => sanitizeCheckpoint(checkpoint))
    .filter((checkpoint): checkpoint is SimulatorSessionCheckpoint => checkpoint !== null)
    .map((checkpoint) => ({
      ...checkpoint,
      entryCount: checkpoint.entries.length,
    }));

  return {
    id,
    title: normalizeSessionTitle(title, fallbackIndex),
    draftQuestion,
    entries: normalizedEntries,
    checkpoints: normalizedCheckpoints,
    createdAt,
    updatedAt,
  };
}

function ensureCurrentSession(state: SimulatorSessionState): SimulatorSessionState {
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

function persistSessionState(state: SimulatorSessionState) {
  const storage = resolveStorage();

  if (!storage) {
    return;
  }

  saveSimulatorSessionState(storage, state);
}

function notifySessionState() {
  for (const listener of listeners) {
    listener();
  }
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

export function isSimulatorSessionPersistenceEnabled(storage: Storage) {
  return storage.getItem(simulatorSessionPersistenceStorageKey) !== "disabled";
}

export function saveSimulatorSessionState(
  storage: Storage,
  state: SimulatorSessionState,
  savedAt = nowIso(),
) {
  if (!isSimulatorSessionPersistenceEnabled(storage)) {
    storage.removeItem(simulatorSessionStorageKey);
    return;
  }

  const payload: StoredSimulatorSessionPayload = {
    version: simulatorSessionStoredPayloadVersion,
    savedAt,
    state,
  };

  storage.setItem(simulatorSessionStorageKey, JSON.stringify(payload));
}

function isExpiredStoredPayload(savedAt: string) {
  const savedAtMs = Date.parse(savedAt);

  if (!Number.isFinite(savedAtMs)) {
    return true;
  }

  return Date.now() - savedAtMs > simulatorSessionRetentionMs;
}

function getStoredPayloadState(parsed: unknown): SimulatorSessionState | null {
  const parsedRecord = asRecord(parsed);

  if (!parsedRecord) {
    return null;
  }

  const version = Reflect.get(parsedRecord, "version");
  const savedAt = Reflect.get(parsedRecord, "savedAt");
  const state = Reflect.get(parsedRecord, "state");

  if (version === simulatorSessionStoredPayloadVersion && typeof savedAt === "string") {
    if (isExpiredStoredPayload(savedAt)) {
      return null;
    }

    return asRecord(state) ? (state as SimulatorSessionState) : null;
  }

  return parsed as SimulatorSessionState;
}

export function loadSimulatorSessionState(storage: Storage): SimulatorSessionState {
  try {
    if (!isSimulatorSessionPersistenceEnabled(storage)) {
      return createInitialSimulatorSessionState();
    }

    const raw = storage.getItem(simulatorSessionStorageKey);

    if (!raw) {
      return createInitialSimulatorSessionState();
    }

    const parsed = JSON.parse(raw) as unknown;
    const storedState = getStoredPayloadState(parsed);

    if (!storedState || typeof storedState !== "object") {
      return createInitialSimulatorSessionState();
    }

    const sessions = Reflect.get(storedState, "sessions");
    const currentSessionId = Reflect.get(storedState, "currentSessionId");

    if (!Array.isArray(sessions) || typeof currentSessionId !== "string") {
      return createInitialSimulatorSessionState();
    }

    const normalizedSessions = sessions
      .map((session, index) => sanitizeSession(session, index + 1))
      .filter((session): session is SimulatorSession => session !== null);

    return ensureCurrentSession({
      currentSessionId,
      sessions: normalizedSessions,
    });
  } catch {
    return createInitialSimulatorSessionState();
  }
}

function createRuntimeInitialState() {
  const storage = resolveStorage();

  if (!storage) {
    return createInitialSimulatorSessionState();
  }

  return loadSimulatorSessionState(storage);
}

let simulatorSessionSnapshot = createRuntimeInitialState();
const simulatorSessionServerSnapshot = createInitialSimulatorSessionState();

export function getSimulatorSessionSnapshot() {
  return simulatorSessionSnapshot;
}

export function getSimulatorSessionServerSnapshot() {
  return simulatorSessionServerSnapshot;
}

export function subscribeToSimulatorSessionState(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getSimulatorSessionPersistenceSnapshot() {
  const storage = resolveStorage();

  if (!storage) {
    return true;
  }

  return isSimulatorSessionPersistenceEnabled(storage);
}

export function getSimulatorSessionPersistenceServerSnapshot() {
  return true;
}

export function updateSimulatorSessionPersistence(enabled: boolean) {
  const storage = resolveStorage();

  if (!storage) {
    return;
  }

  if (enabled) {
    storage.removeItem(simulatorSessionPersistenceStorageKey);
    saveSimulatorSessionState(storage, simulatorSessionSnapshot);
  } else {
    storage.setItem(simulatorSessionPersistenceStorageKey, "disabled");
    storage.removeItem(simulatorSessionStorageKey);
  }

  notifySessionState();
}

export function updateSimulatorSessionSnapshot(update: SimulatorSessionUpdater) {
  simulatorSessionSnapshot = ensureCurrentSession(update(simulatorSessionSnapshot));
  persistSessionState(simulatorSessionSnapshot);
  notifySessionState();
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

export function resetSimulatorSessionStorageForTests() {
  simulatorSessionSnapshot = createInitialSimulatorSessionState();
  const storage = resolveStorage();

  if (storage) {
    storage.removeItem(simulatorSessionStorageKey);
    storage.removeItem(simulatorSessionPersistenceStorageKey);
  }

  notifySessionState();
}
