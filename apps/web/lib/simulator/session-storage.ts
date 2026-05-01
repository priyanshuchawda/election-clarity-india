import { ensureCurrentSession, createInitialSimulatorSessionState } from "./session-mutations";
import { sanitizeStoredSimulatorSessionState } from "./session-sanitizers";
import {
  simulatorSessionPersistenceStorageKey,
  simulatorSessionStorageKey,
  simulatorSessionStoredPayloadVersion,
  type SimulatorSessionState,
  type StoredSimulatorSessionPayload,
} from "./session-types";

function isBrowser() {
  return typeof window !== "undefined";
}

function nowIso() {
  return new Date().toISOString();
}

export function resolveSimulatorSessionStorage(): Storage | null {
  if (!isBrowser()) {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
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
    const storedState = sanitizeStoredSimulatorSessionState(parsed);

    if (!storedState) {
      return createInitialSimulatorSessionState();
    }

    return ensureCurrentSession(storedState);
  } catch {
    return createInitialSimulatorSessionState();
  }
}
