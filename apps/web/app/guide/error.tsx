"use client";

import { useEffect } from "react";

export default function GuideError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Guide error:", error);
  }, [error]);

  return (
    <main
      id="guide-error"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-16"
      role="alert"
      aria-live="assertive"
    >
      <div className="w-full rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)] sm:p-10">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-2xl text-foreground">Guide unavailable</h1>
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
              Error
            </span>
          </div>
          <p className="text-sm leading-7 text-muted-foreground">
            The voter guide hit an unexpected error. You can retry or visit the official ECI website
            directly.
          </p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              id="guide-error-retry"
              className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              type="button"
              onClick={reset}
            >
              Try again
            </button>
            <a
              href="https://voters.eci.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Visit ECI Voters Portal
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
