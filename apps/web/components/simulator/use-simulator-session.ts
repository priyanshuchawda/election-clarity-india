import { useSyncExternalStore } from "react";

import {
  getCurrentSimulatorSession,
  getSimulatorSessionPersistenceServerSnapshot,
  getSimulatorSessionPersistenceSnapshot,
  getSimulatorSessionServerSnapshot,
  getSimulatorSessionSnapshot,
  subscribeToSimulatorSessionState,
} from "@/lib/simulator/session-store";

function getPlaygroundSessionView(sessionState: ReturnType<typeof getSimulatorSessionSnapshot>) {
  const currentSession = getCurrentSimulatorSession(sessionState);
  const latestEntry = currentSession.entries.at(-1) ?? null;

  return {
    currentSession,
    result: latestEntry?.response ?? null,
    draftQuestion: currentSession.draftQuestion,
    reversedEntries: [...currentSession.entries].reverse(),
  };
}

export function useSimulatorSessionView() {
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

export function useSimulatorSessionPersistence() {
  return useSyncExternalStore(
    subscribeToSimulatorSessionState,
    getSimulatorSessionPersistenceSnapshot,
    getSimulatorSessionPersistenceServerSnapshot,
  );
}
