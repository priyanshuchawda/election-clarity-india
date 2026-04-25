"use client";

import { Component, type ReactNode } from "react";

interface PanelErrorBoundaryProps {
  children: ReactNode;
  /** Label displayed in the fallback card when the panel crashes. */
  panelName: string;
}

interface PanelErrorBoundaryState {
  hasError: boolean;
}

/**
 * A lightweight error boundary scoped to a single UI panel.
 * Prevents a crash in one panel (e.g. guide section, timeline,
 * or simulator) from tearing down the entire application.
 *
 * Reference: scn/apps/web/src/components/PanelErrorBoundary.tsx
 */
export class PanelErrorBoundary extends Component<
  PanelErrorBoundaryProps,
  PanelErrorBoundaryState
> {
  override state: PanelErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError() {
    return { hasError: true } satisfies PanelErrorBoundaryState;
  }

  override componentDidCatch(error: unknown) {
    console.error(`[PanelErrorBoundary] ${this.props.panelName} crashed:`, error);
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
  };

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section
        className="rounded-2xl border border-border bg-panel/95 p-6"
        aria-label={`${this.props.panelName} error`}
        role="alert"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">{this.props.panelName}</span>
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
              Error
            </span>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            This section encountered an unexpected error and was isolated to protect the rest of the
            page.
          </p>
          <button
            className="inline-flex items-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            type="button"
            onClick={this.handleRetry}
          >
            Retry this section
          </button>
        </div>
      </section>
    );
  }
}
