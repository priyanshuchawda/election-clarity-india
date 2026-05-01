"use client";

import { useId, useState } from "react";

import { AssistantOutput } from "./assistant-output";
import { SimulatorQuestionForm } from "./simulator-question-form";
import { SimulatorSessionPanel } from "./simulator-session-panel";
import type { SimulatorAnswerPreferences } from "./simulator-utils";
import { useAssistantSubmit } from "./use-assistant-submit";
import { useSimulatorSessionPersistence, useSimulatorSessionView } from "./use-simulator-session";

export function SimulatorPlayground() {
  const outputTitleId = useId();
  const outputStatusId = useId();
  const preferenceStatusId = useId();
  const [answerPreferences, setAnswerPreferences] = useState<SimulatorAnswerPreferences>({
    language: "English",
    accessibilityNeeds: [],
  });
  const { sessionState, currentSession, result, draftQuestion, reversedEntries } =
    useSimulatorSessionView();
  const isPersistenceEnabled = useSimulatorSessionPersistence();
  const { error, handleSubmit, isPending, outputHeadingRef, setError } = useAssistantSubmit({
    draftQuestion,
    preferences: answerPreferences,
    result,
  });

  return (
    <section aria-labelledby="simulator-playground-heading" className="space-y-4">
      <div className="space-y-2">
        <h2 id="simulator-playground-heading" className="font-serif text-3xl leading-tight">
          Interactive playground
        </h2>
        <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
          This flow can keep simulator sessions in this browser, so you can compare answers, restore
          checkpoints, and manage local history while iterating on voter questions.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-6">
          <SimulatorSessionPanel
            currentSession={currentSession}
            draftQuestion={draftQuestion}
            isPending={isPending}
            isPersistenceEnabled={isPersistenceEnabled}
            onClearError={() => {
              setError(null);
            }}
            sessionState={sessionState}
          />
          <SimulatorQuestionForm
            answerPreferences={answerPreferences}
            draftQuestion={draftQuestion}
            isPending={isPending}
            onSubmit={handleSubmit}
            preferenceStatusId={preferenceStatusId}
            setAnswerPreferences={setAnswerPreferences}
          />
        </div>

        <AssistantOutput
          currentSession={currentSession}
          error={error}
          isPending={isPending}
          isPersistenceEnabled={isPersistenceEnabled}
          outputHeadingRef={outputHeadingRef}
          outputStatusId={outputStatusId}
          outputTitleId={outputTitleId}
          result={result}
          reversedEntries={reversedEntries}
        />
      </div>
    </section>
  );
}
