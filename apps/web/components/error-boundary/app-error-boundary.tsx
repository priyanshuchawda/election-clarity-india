"use client";

import { Component, type ReactNode } from "react";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level error boundary wrapping the full app content.
 * Catches unhandled rendering errors and provides recovery actions
 * (retry or full reload) so the user never sees a blank screen.
 *
 * Reference: scn/apps/web/src/components/AppErrorBoundary.tsx
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError() {
    return { hasError: true } satisfies AppErrorBoundaryState;
  }

  override componentDidCatch(error: unknown) {
    console.error("Unhandled app rendering error:", error);
  }

  private handleTryAgain = () => {
    this.setState({ hasError: false });
  };

  private handleReload = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-16"
        role="alert"
        aria-live="assertive"
      >
        <div className="w-full rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)] sm:p-10">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-serif text-2xl text-foreground">Something went wrong</h1>
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                Recovered
              </span>
            </div>
            <p className="text-sm leading-7 text-muted-foreground">
              The app hit an unexpected rendering error. You can retry the current screen or reload
              the app to start fresh.
            </p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <button
                className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                type="button"
                onClick={this.handleTryAgain}
              >
                Try again
              </button>
              <button
                className="inline-flex items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                type="button"
                onClick={this.handleReload}
              >
                Reload app
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }
}
