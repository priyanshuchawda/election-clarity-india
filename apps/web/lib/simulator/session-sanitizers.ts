import {
  sessionTitleMaxLength,
  simulatorSessionRetentionMs,
  simulatorSessionStoredPayloadVersion,
  type SimulatorHistoryEntry,
  type SimulatorSession,
  type SimulatorSessionCheckpoint,
  type SimulatorSessionState,
} from "./session-types";
import type { AssistantResponse } from "@/lib/assistant/contracts";

export function normalizeSessionTitle(value: string, fallbackIndex: number) {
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

export function sanitizeStoredSimulatorSessionState(parsed: unknown): SimulatorSessionState | null {
  const storedState = getStoredPayloadState(parsed);

  if (!storedState || typeof storedState !== "object") {
    return null;
  }

  const sessions = Reflect.get(storedState, "sessions");
  const currentSessionId = Reflect.get(storedState, "currentSessionId");

  if (!Array.isArray(sessions) || typeof currentSessionId !== "string") {
    return null;
  }

  const normalizedSessions = sessions
    .map((session, index) => sanitizeSession(session, index + 1))
    .filter((session): session is SimulatorSession => session !== null);

  return {
    currentSessionId,
    sessions: normalizedSessions,
  };
}
