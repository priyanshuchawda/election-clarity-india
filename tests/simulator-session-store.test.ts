import {
  addSimulatorSession,
  appendHistoryEntryToCurrentSession,
  buildSessionTitle,
  createInitialSimulatorSessionState,
  getSimulatorSessionServerSnapshot,
  loadSimulatorSessionState,
  resetSimulatorSessionStorageForTests,
  restoreCheckpointForCurrentSession,
  saveCheckpointForCurrentSession,
  saveSimulatorSessionState,
  selectSimulatorSession,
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
});
