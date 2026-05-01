import {
  addSimulatorSession,
  appendHistoryEntryToCurrentSession,
  buildSessionTitle,
  clearSimulatorSessionHistory,
  createInitialSimulatorSessionState,
  deleteCheckpointForCurrentSession,
  deleteSimulatorSession,
  getSimulatorSessionServerSnapshot,
  isSimulatorSessionPersistenceEnabled,
  loadSimulatorSessionState,
  resetSimulatorSessionStorageForTests,
  restoreCheckpointForCurrentSession,
  saveCheckpointForCurrentSession,
  saveSimulatorSessionState,
  selectSimulatorSession,
  simulatorSessionPersistenceStorageKey,
  simulatorSessionRetentionDays,
  simulatorSessionStorageKey,
  updateCurrentSessionDraft,
} from "@/lib/simulator/session-store";
import type { AssistantResponse } from "@/lib/assistant/contracts";

const mockAssistantResponse: AssistantResponse = {
  mode: "guide",
  title: "Guide answer",
  summary: "Use the official flow.",
  steps: ["Check the voter portal.", "Confirm your polling details."],
  citations: [
    {
      label: "Voters' Services Portal",
      url: "https://voters.eci.gov.in/",
    },
  ],
  lastUpdated: "2026-04-22",
  safetyNotice: "Guide answers are educational.",
  usedLiveModel: false,
  runtime: {
    source: "template",
    attemptedModels: [],
  },
};

describe("simulator session store", () => {
  afterEach(() => {
    resetSimulatorSessionStorageForTests();
  });

  it("creates readable titles from first questions", () => {
    expect(buildSessionTitle("How do I check candidate affidavits?", 1)).toBe(
      "How do I check candidate affidavits?",
    );
    expect(
      buildSessionTitle(
        "This is a much longer question that should be trimmed before it becomes the session title",
        2,
      ),
    ).toBe("This is a much longer question that shoul...");
  });

  it("returns a stable server snapshot for useSyncExternalStore", () => {
    expect(getSimulatorSessionServerSnapshot()).toBe(getSimulatorSessionServerSnapshot());
  });

  it("saves, loads, and normalizes stored session state", () => {
    const state = appendHistoryEntryToCurrentSession(
      updateCurrentSessionDraft(
        createInitialSimulatorSessionState(),
        "Explain VVPAT in simple words.",
      ),
      "Explain VVPAT in simple words.",
      mockAssistantResponse,
    );

    saveSimulatorSessionState(window.localStorage, state);

    expect(loadSimulatorSessionState(window.localStorage)).toEqual(state);
  });

  it("migrates legacy unversioned stored session state", () => {
    const legacyState = appendHistoryEntryToCurrentSession(
      createInitialSimulatorSessionState(),
      "How do I confirm my polling booth?",
      mockAssistantResponse,
    );

    window.localStorage.setItem(simulatorSessionStorageKey, JSON.stringify(legacyState));

    const loadedState = loadSimulatorSessionState(window.localStorage);

    expect(loadedState.sessions).toHaveLength(1);
    expect(loadedState.currentSessionId).toBe(legacyState.currentSessionId);
    expect(loadedState.sessions[0]?.entries[0]?.question).toBe(
      "How do I confirm my polling booth?",
    );
  });

  it("falls back to a clean initial session when stored data is invalid", () => {
    const invalidStorage = {
      getItem(key: string) {
        return key === simulatorSessionStorageKey ? '{"bad":true}' : null;
      },
      setItem() {},
    };

    const state = loadSimulatorSessionState(invalidStorage as unknown as Storage);

    expect(state.sessions).toHaveLength(1);
    expect(state.currentSessionId).toBe(state.sessions[0]?.id);
  });

  it("falls back to a clean initial session when stored JSON is corrupted", () => {
    window.localStorage.setItem(simulatorSessionStorageKey, "{broken-json");

    const state = loadSimulatorSessionState(window.localStorage);

    expect(state.sessions).toHaveLength(1);
    expect(state.currentSessionId).toBe(state.sessions[0]?.id);
  });

  it("expires stored session history after the retention TTL", () => {
    const state = appendHistoryEntryToCurrentSession(
      createInitialSimulatorSessionState(),
      "How do I find my polling station?",
      mockAssistantResponse,
    );
    const expiredSavedAt = new Date(
      Date.now() - (simulatorSessionRetentionDays + 1) * 24 * 60 * 60 * 1000,
    ).toISOString();

    saveSimulatorSessionState(window.localStorage, state, expiredSavedAt);

    const loadedState = loadSimulatorSessionState(window.localStorage);

    expect(loadedState.sessions).toHaveLength(1);
    expect(loadedState.sessions[0]?.entries).toHaveLength(0);
  });

  it("does not persist simulator history when browser persistence is disabled", () => {
    window.localStorage.setItem(simulatorSessionPersistenceStorageKey, "disabled");
    const state = appendHistoryEntryToCurrentSession(
      createInitialSimulatorSessionState(),
      "How do I update my address?",
      mockAssistantResponse,
    );

    saveSimulatorSessionState(window.localStorage, state);

    expect(isSimulatorSessionPersistenceEnabled(window.localStorage)).toBe(false);
    expect(window.localStorage.getItem(simulatorSessionStorageKey)).toBeNull();
    expect(loadSimulatorSessionState(window.localStorage).sessions[0]?.entries).toHaveLength(0);
  });

  it("can switch sessions and restore a saved checkpoint", () => {
    const firstState = appendHistoryEntryToCurrentSession(
      updateCurrentSessionDraft(
        createInitialSimulatorSessionState(),
        "What happens if my name is missing?",
      ),
      "What happens if my name is missing?",
      mockAssistantResponse,
    );
    const checkpointState = saveCheckpointForCurrentSession(firstState);
    const secondSessionState = addSimulatorSession(checkpointState);
    const restoredCurrent = selectSimulatorSession(
      secondSessionState,
      checkpointState.currentSessionId,
    );
    const checkpointId =
      restoredCurrent.sessions.find((session) => session.id === restoredCurrent.currentSessionId)
        ?.checkpoints[0]?.id ?? "";
    const restoredState = restoreCheckpointForCurrentSession(restoredCurrent, checkpointId);

    expect(restoredState.currentSessionId).toBe(checkpointState.currentSessionId);
    expect(restoredState.sessions).toHaveLength(2);
    expect(
      restoredState.sessions.find((session) => session.id === restoredState.currentSessionId)
        ?.entries[0]?.question,
    ).toMatch(/name is missing/i);
  });

  it("clears all stored simulator history back to a fresh session", () => {
    const state = appendHistoryEntryToCurrentSession(
      createInitialSimulatorSessionState(),
      "What happens if I lose my voter slip?",
      mockAssistantResponse,
    );

    const clearedState = clearSimulatorSessionHistory();

    expect(state.sessions[0]?.entries).toHaveLength(1);
    expect(clearedState.sessions).toHaveLength(1);
    expect(clearedState.sessions[0]?.entries).toHaveLength(0);
    expect(clearedState.currentSessionId).toBe(clearedState.sessions[0]?.id);
  });

  it("deletes individual sessions while preserving a valid current session", () => {
    const firstState = appendHistoryEntryToCurrentSession(
      createInitialSimulatorSessionState(),
      "How do I check my registration?",
      mockAssistantResponse,
    );
    const secondState = addSimulatorSession(firstState);
    const deletedCurrentState = deleteSimulatorSession(secondState, secondState.currentSessionId);

    expect(deletedCurrentState.sessions).toHaveLength(1);
    expect(deletedCurrentState.currentSessionId).toBe(firstState.currentSessionId);

    const deletedLastState = deleteSimulatorSession(
      deletedCurrentState,
      deletedCurrentState.currentSessionId,
    );

    expect(deletedLastState.sessions).toHaveLength(1);
    expect(deletedLastState.sessions[0]?.entries).toHaveLength(0);
    expect(deletedLastState.currentSessionId).toBe(deletedLastState.sessions[0]?.id);
  });

  it("deletes individual checkpoints from the current session", () => {
    const state = saveCheckpointForCurrentSession(
      appendHistoryEntryToCurrentSession(
        createInitialSimulatorSessionState(),
        "How do I find candidate details?",
        mockAssistantResponse,
      ),
    );
    const checkpointId = state.sessions[0]?.checkpoints[0]?.id ?? "";

    const nextState = deleteCheckpointForCurrentSession(state, checkpointId);

    expect(state.sessions[0]?.checkpoints).toHaveLength(1);
    expect(nextState.sessions[0]?.checkpoints).toHaveLength(0);
  });
});
