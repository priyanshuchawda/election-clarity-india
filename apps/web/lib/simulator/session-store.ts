import { createInitialSimulatorSessionState, ensureCurrentSession } from "./session-mutations";
import {
  isSimulatorSessionPersistenceEnabled,
  loadSimulatorSessionState,
  resolveSimulatorSessionStorage,
  saveSimulatorSessionState,
} from "./session-storage";
import {
  simulatorSessionPersistenceStorageKey,
  simulatorSessionStorageKey,
  type SimulatorSessionUpdater,
} from "./session-types";

export * from "./session-mutations";
export * from "./session-storage";
export * from "./session-types";

const listeners = new Set<() => void>();

function createRuntimeInitialState() {
  const storage = resolveSimulatorSessionStorage();

  if (!storage) {
    return createInitialSimulatorSessionState();
  }

  return loadSimulatorSessionState(storage);
}

let simulatorSessionSnapshot = createRuntimeInitialState();
const simulatorSessionServerSnapshot = createInitialSimulatorSessionState();

function persistSessionState() {
  const storage = resolveSimulatorSessionStorage();

  if (!storage) {
    return;
  }

  saveSimulatorSessionState(storage, simulatorSessionSnapshot);
}

function notifySessionState() {
  for (const listener of listeners) {
    listener();
  }
}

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
  const storage = resolveSimulatorSessionStorage();

  if (!storage) {
    return true;
  }

  return isSimulatorSessionPersistenceEnabled(storage);
}

export function getSimulatorSessionPersistenceServerSnapshot() {
  return true;
}

export function updateSimulatorSessionPersistence(enabled: boolean) {
  const storage = resolveSimulatorSessionStorage();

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
  persistSessionState();
  notifySessionState();
}

export function resetSimulatorSessionStorageForTests() {
  simulatorSessionSnapshot = createInitialSimulatorSessionState();
  const storage = resolveSimulatorSessionStorage();

  if (storage) {
    storage.removeItem(simulatorSessionStorageKey);
    storage.removeItem(simulatorSessionPersistenceStorageKey);
  }

  notifySessionState();
}
