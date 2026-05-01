import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type MutableRefObject,
} from "react";

import type { AssistantRequest, AssistantResponse } from "@/lib/ai/types";
import { getFirebaseAppCheckToken } from "@/lib/firebase/app-check";
import {
  appendHistoryEntryToCurrentSession,
  updateSimulatorSessionSnapshot,
} from "@/lib/simulator/session-store";

import type { SimulatorAnswerPreferences } from "./simulator-utils";

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === "AbortError";
}

function useOutputHeadingFocus(result: unknown, error: string | null) {
  const outputHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (result || error) {
      outputHeadingRef.current?.focus();
    }
  }, [error, result]);

  return outputHeadingRef;
}

async function runSimulatorQuestionSubmission({
  submittedQuestion,
  preferences,
  abortControllerRef,
  setError,
}: {
  submittedQuestion: string;
  preferences: SimulatorAnswerPreferences;
  abortControllerRef: MutableRefObject<AbortController | null>;
  setError: (message: string | null) => void;
}) {
  if (abortControllerRef.current) {
    abortControllerRef.current.abort();
  }
  abortControllerRef.current = new AbortController();

  try {
    const { data, ok } = await submitAssistantQuestion(
      submittedQuestion,
      preferences,
      abortControllerRef.current.signal,
    );

    if (!ok) {
      setError(data.error ?? "Unable to process the request.");
      return;
    }

    updateSimulatorSessionSnapshot((previousState) =>
      appendHistoryEntryToCurrentSession(previousState, submittedQuestion, data),
    );
  } catch (error: unknown) {
    if (isAbortError(error)) {
      return;
    }
    setError("Unable to process the request.");
  }
}

function buildSimulatorAssistantRequest(
  question: string,
  preferences: SimulatorAnswerPreferences,
): AssistantRequest {
  const userConstraints: NonNullable<AssistantRequest["userConstraints"]> = {
    language: preferences.language,
    responseStyle: preferences.accessibilityNeeds.includes("plain language")
      ? "concise"
      : "standard",
  };

  if (preferences.accessibilityNeeds.length > 0) {
    userConstraints.accessibilityNeeds = preferences.accessibilityNeeds;
  }

  return {
    contractVersion: "2",
    question,
    userConstraints,
  };
}

async function submitAssistantQuestion(
  question: string,
  preferences: SimulatorAnswerPreferences,
  signal: AbortSignal,
) {
  const appCheckToken = await getFirebaseAppCheckToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (appCheckToken) {
    headers["x-firebase-appcheck"] = appCheckToken;
  }

  const response = await fetch("/api/assistant", {
    method: "POST",
    headers,
    body: JSON.stringify(buildSimulatorAssistantRequest(question, preferences)),
    signal,
  });

  return {
    data: (await response.json()) as AssistantResponse & { error?: string },
    ok: response.ok,
  };
}

export function useAssistantSubmit({
  draftQuestion,
  preferences,
  result,
}: {
  draftQuestion: string;
  preferences: SimulatorAnswerPreferences;
  result: AssistantResponse | null;
}) {
  const abortControllerRef = useRef<AbortController | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const outputHeadingRef = useOutputHeadingFocus(result, error);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const submittedQuestion = draftQuestion.trim();

      if (submittedQuestion.length === 0) {
        setError("Enter a voter-process question before generating a response.");
        return;
      }

      setError(null);

      startTransition(() => {
        void runSimulatorQuestionSubmission({
          submittedQuestion,
          preferences,
          abortControllerRef,
          setError,
        });
      });
    },
    [draftQuestion, preferences, startTransition],
  );

  return {
    error,
    handleSubmit,
    isPending,
    outputHeadingRef,
    setError,
  };
}
