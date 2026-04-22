"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AssistantResponse } from "@/lib/ai/types";

const sampleQuestions = [
  "What happens if my name is missing on polling day?",
  "How do I check candidate affidavits?",
  "Can you tell me who I should vote for?",
];

export function SimulatorPlayground() {
  const outputTitleId = useId();
  const outputStatusId = useId();
  const outputHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const [question, setQuestion] = useState(sampleQuestions[0]);
  const [result, setResult] = useState<AssistantResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (result || error) {
      outputHeadingRef.current?.focus();
    }
  }, [error, result]);

  const outputStatusMessage = isPending
    ? "Generating assistant response."
    : error
      ? "Assistant request failed."
      : result
        ? "Assistant response ready."
        : "Ready for the next question.";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question }),
      });

      const data = await response.json();

      if (!response.ok) {
        setResult(null);
        setError(data.error ?? "Unable to process the request.");
        return;
      }

      setResult(data);
    });
  }

  return (
    <section aria-labelledby="simulator-playground-heading" className="space-y-4">
      <div className="space-y-2">
        <h2 id="simulator-playground-heading" className="font-serif text-3xl leading-tight">
          Interactive playground
        </h2>
        <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
          This form exercises the same assistant route that Phase 4 will later ground with real
          India election data.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="border-border/80 bg-panel/95">
          <CardHeader>
            <CardTitle>Try the assistant</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <label className="block text-sm font-semibold" htmlFor="question">
                Question
              </label>
              <textarea
                id="question"
                className="min-h-36 w-full rounded-[1.25rem] border border-border bg-background px-4 py-3 text-sm leading-7 outline-none ring-ring/60 placeholder:text-muted-foreground focus:ring-4"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ask a process question"
              />
              <div className="flex flex-wrap gap-2">
                {sampleQuestions.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    className="rounded-full border border-border bg-background/80 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground"
                    onClick={() => setQuestion(sample)}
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

        <Card className="border-border/80 bg-panel/95">
          <CardHeader>
            <CardTitle id={outputTitleId} ref={outputHeadingRef} tabIndex={-1}>
              Assistant output
            </CardTitle>
          </CardHeader>
          <CardContent
            aria-busy={isPending}
            aria-describedby={outputStatusId}
            aria-labelledby={outputTitleId}
            className="space-y-4 text-sm"
            role="region"
          >
            <p
              id={outputStatusId}
              aria-atomic="true"
              className="rounded-[1.25rem] bg-background/80 px-4 py-3 font-medium text-muted-foreground"
              role="status"
            >
              {outputStatusMessage}
            </p>
            {error ? (
              <p
                className="rounded-[1.25rem] border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            {!result && !error ? (
              <p className="rounded-[1.25rem] border border-dashed border-border px-4 py-6 text-muted-foreground">
                Submit a question to see the structured assistant response.
              </p>
            ) : null}

            {result ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-accent-foreground">
                    {result.mode.replaceAll("_", " ")}
                  </span>
                  <span className="text-muted-foreground">
                    {result.runtime.source === "primary" &&
                      `Primary model: ${result.runtime.model}`}
                    {result.runtime.source === "fallback" &&
                      `Fallback model: ${result.runtime.model}`}
                    {result.runtime.source === "template" && "Template-backed"}
                    {result.runtime.source === "refusal" && "Refusal mode"}
                  </span>
                </div>
                <div>
                  <h3 className="font-serif text-3xl leading-tight">{result.title}</h3>
                  <p className="mt-3 leading-7 text-muted-foreground">{result.summary}</p>
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Steps
                  </p>
                  <ol className="mt-3 space-y-3">
                    {result.steps.map((step) => (
                      <li
                        key={step}
                        className="rounded-[1.25rem] bg-background/80 px-4 py-3 leading-7"
                      >
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Citations
                  </p>
                  <ul className="mt-3 space-y-3">
                    {result.citations.map((citation) => (
                      <li key={citation.url}>
                        <a
                          className="font-semibold text-accent underline-offset-4 hover:underline"
                          href={citation.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {citation.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-[1.25rem] bg-background/80 px-4 py-3 text-muted-foreground">
                  <p>{result.safetyNotice}</p>
                  <p className="mt-2">Last updated: {result.lastUpdated}</p>
                  <p className="mt-2">
                    Attempted models:{" "}
                    {result.runtime.attemptedModels.length > 0
                      ? result.runtime.attemptedModels.join(", ")
                      : "none"}
                  </p>
                  {result.runtime.failureReason ? (
                    <p className="mt-1">Runtime fallback reason: {result.runtime.failureReason}</p>
                  ) : null}
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
