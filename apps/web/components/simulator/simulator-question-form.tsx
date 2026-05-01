import type { Dispatch, FormEvent, SetStateAction } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  updateCurrentSessionDraft,
  updateSimulatorSessionSnapshot,
} from "@/lib/simulator/session-store";

import {
  accessibilityPreferenceOptions,
  answerLanguageOptions,
  formatPreferenceStatus,
  sampleQuestions,
  type SimulatorAnswerPreferences,
} from "./simulator-utils";

function toggleAccessibilityPreference({
  isChecked,
  setAnswerPreferences,
  value,
}: {
  isChecked: boolean;
  setAnswerPreferences: Dispatch<SetStateAction<SimulatorAnswerPreferences>>;
  value: string;
}) {
  setAnswerPreferences((previousPreferences) => {
    const accessibilityNeeds = isChecked
      ? Array.from(new Set([...previousPreferences.accessibilityNeeds, value]))
      : previousPreferences.accessibilityNeeds.filter((need) => need !== value);

    return {
      ...previousPreferences,
      accessibilityNeeds,
    };
  });
}

export function SimulatorQuestionForm({
  answerPreferences,
  draftQuestion,
  isPending,
  onSubmit,
  preferenceStatusId,
  setAnswerPreferences,
}: {
  answerPreferences: SimulatorAnswerPreferences;
  draftQuestion: string;
  isPending: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  preferenceStatusId: string;
  setAnswerPreferences: Dispatch<SetStateAction<SimulatorAnswerPreferences>>;
}) {
  const preferenceStatusMessage = formatPreferenceStatus(answerPreferences);

  return (
    <Card className="border-border/80 bg-panel/95">
      <CardHeader>
        <CardTitle>Try the assistant</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit}>
          <fieldset
            className="space-y-4 rounded-[1.25rem] border border-border bg-background/70 p-4"
            aria-describedby={preferenceStatusId}
          >
            <legend className="text-sm font-semibold text-foreground">Answer preferences</legend>
            <label className="block text-sm font-semibold" htmlFor="answer-language">
              Response language
              <select
                id="answer-language"
                className="mt-2 w-full rounded-[1rem] border border-border bg-panel px-4 py-3 text-base font-normal outline-none ring-ring/60 focus:ring-4"
                value={answerPreferences.language}
                onChange={(event) => {
                  setAnswerPreferences((previousPreferences) => ({
                    ...previousPreferences,
                    language: event.target.value,
                  }));
                }}
              >
                {answerLanguageOptions.map((language) => (
                  <option key={language} value={language}>
                    {language}
                  </option>
                ))}
              </select>
            </label>
            <div className="space-y-3">
              {accessibilityPreferenceOptions.map((option) => (
                <label
                  key={option.id}
                  className="flex items-start gap-3 text-sm font-semibold text-foreground"
                >
                  <input
                    type="checkbox"
                    className="mt-1 size-4 rounded border-border accent-[hsl(var(--accent))]"
                    checked={answerPreferences.accessibilityNeeds.includes(option.value)}
                    onChange={(event) => {
                      toggleAccessibilityPreference({
                        isChecked: event.currentTarget.checked,
                        setAnswerPreferences,
                        value: option.value,
                      });
                    }}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
            <p
              id={preferenceStatusId}
              aria-live="polite"
              className="rounded-[1rem] bg-panel px-4 py-3 text-sm leading-7 text-muted-foreground"
            >
              {preferenceStatusMessage}
            </p>
          </fieldset>
          <label className="block text-sm font-semibold" htmlFor="question">
            Question
          </label>
          <textarea
            id="question"
            name="question"
            autoComplete="off"
            spellCheck={false}
            className="min-h-36 w-full rounded-[1.25rem] border border-border bg-background px-4 py-3 text-sm leading-7 outline-none ring-ring/60 placeholder:text-muted-foreground focus:ring-4"
            value={draftQuestion}
            onChange={(event) => {
              updateSimulatorSessionSnapshot((previousState) =>
                updateCurrentSessionDraft(previousState, event.target.value),
              );
            }}
            placeholder="Ask a voter-process question..."
          />
          <div className="flex flex-wrap gap-2">
            {sampleQuestions.map((sample) => (
              <button
                key={sample}
                type="button"
                aria-label={`Use sample question: ${sample}`}
                className="rounded-full border border-border bg-background/80 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  updateSimulatorSessionSnapshot((previousState) =>
                    updateCurrentSessionDraft(previousState, sample),
                  );
                }}
              >
                {sample}
              </button>
            ))}
          </div>
          <Button size="lg" type="submit" disabled={isPending}>
            {isPending ? "Generating..." : "Generate response"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
