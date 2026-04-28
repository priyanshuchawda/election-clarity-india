"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Next.js App Router error boundary for all routes under the root layout.
 * Catches unhandled rendering and async errors at the route level and
 * presents actionable recovery options instead of a blank screen.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route-level error:", error);
  }, [error]);

  return (
    <main
      id="route-error"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-16"
      role="alert"
      aria-live="assertive"
    >
      <div className="w-full rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)] sm:p-10">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-2xl text-foreground">Something went wrong</h1>
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
              Error
            </span>
          </div>
          <p className="text-sm leading-7 text-muted-foreground">
            This page encountered an unexpected error. You can try loading it again or return to the
            home page.
          </p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              id="error-retry-button"
              className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              type="button"
              onClick={reset}
            >
              Try again
            </button>
            {/* Use Next.js Link for client-side routing — not bare <a> */}
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Go to Home Page
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
