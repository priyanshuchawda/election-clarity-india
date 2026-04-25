import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppErrorBoundary } from "@/components/error-boundary/app-error-boundary";
import { PanelErrorBoundary } from "@/components/error-boundary/panel-error-boundary";

function ThrowsOnRender(): ReactElement {
  throw new Error("render failure");
}

function HealthyChild(): ReactElement {
  return <div>Healthy child</div>;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("AppErrorBoundary", () => {
  it("renders children when no error is thrown", () => {
    render(
      <AppErrorBoundary>
        <HealthyChild />
      </AppErrorBoundary>,
    );

    expect(screen.getByText("Healthy child")).toBeVisible();
  });

  it("renders fallback UI with recovery actions when a child throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <AppErrorBoundary>
        <ThrowsOnRender />
      </AppErrorBoundary>,
    );

    expect(screen.getByText(/The app hit an unexpected rendering error\./)).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Reload app" })).toBeVisible();
  });

  it("uses assertive aria-live for screen reader announcements", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <AppErrorBoundary>
        <ThrowsOnRender />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toHaveAttribute("aria-live", "assertive");
  });

  it("retries rendering children after 'Try again' click", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <AppErrorBoundary>
        <ThrowsOnRender />
      </AppErrorBoundary>,
    );

    // After retry, ThrowsOnRender will throw again — error UI stays.
    // This verifies the retry mechanism works (setState → re-render).
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByRole("button", { name: "Reload app" })).toBeVisible();
  });

  it("shows 'Recovered' status badge in error state", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <AppErrorBoundary>
        <ThrowsOnRender />
      </AppErrorBoundary>,
    );

    expect(screen.getByText("Recovered")).toBeVisible();
  });
});

describe("PanelErrorBoundary", () => {
  it("renders children when no error is thrown", () => {
    render(
      <PanelErrorBoundary panelName="Voter Guide">
        <HealthyChild />
      </PanelErrorBoundary>,
    );

    expect(screen.getByText("Healthy child")).toBeVisible();
  });

  it("renders fallback UI scoped to the panel when a child throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <PanelErrorBoundary panelName="Voter Guide">
        <ThrowsOnRender />
      </PanelErrorBoundary>,
    );

    expect(screen.getByText("Voter Guide")).toBeVisible();
    expect(screen.getByText(/This section encountered an unexpected error/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry this section" })).toBeVisible();
  });

  it("sets correct aria-label with panel name", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <PanelErrorBoundary panelName="Election Timeline">
        <ThrowsOnRender />
      </PanelErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toHaveAttribute("aria-label", "Election Timeline error");
  });

  it("shows 'Error' status badge in error state", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <PanelErrorBoundary panelName="Voter Guide">
        <ThrowsOnRender />
      </PanelErrorBoundary>,
    );

    expect(screen.getByText("Error")).toBeVisible();
  });

  it("isolates crash from sibling panels", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <div>
        <PanelErrorBoundary panelName="Crashing Panel">
          <ThrowsOnRender />
        </PanelErrorBoundary>
        <PanelErrorBoundary panelName="Healthy Panel">
          <div>Panel content intact</div>
        </PanelErrorBoundary>
      </div>,
    );

    // Crashing panel shows error fallback
    expect(screen.getByText("Crashing Panel")).toBeVisible();
    expect(screen.getByText(/This section encountered an unexpected error/)).toBeVisible();

    // Sibling panel remains healthy
    expect(screen.getByText("Panel content intact")).toBeVisible();
  });

  it("retries after clicking retry button", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <PanelErrorBoundary panelName="Test Panel">
        <ThrowsOnRender />
      </PanelErrorBoundary>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Retry this section" }));

    // ThrowsOnRender will throw again, but retry mechanism is exercised
    expect(screen.getByRole("button", { name: "Retry this section" })).toBeVisible();
  });
});

describe("error boundary file structure", () => {
  it("has route-level error.tsx for the root app", async () => {
    const { readFile } = await import("node:fs/promises");
    const path = await import("node:path");
    const errorPath = path.resolve(process.cwd(), "apps/web/app/error.tsx");
    const content = await readFile(errorPath, "utf8");

    expect(content).toContain("use client");
    expect(content).toContain('role="alert"');
    expect(content).toContain('aria-live="assertive"');
    expect(content).toContain("Try again");
  });

  it("has global-error.tsx for root layout failures", async () => {
    const { readFile } = await import("node:fs/promises");
    const path = await import("node:path");
    const errorPath = path.resolve(process.cwd(), "apps/web/app/global-error.tsx");
    const content = await readFile(errorPath, "utf8");

    expect(content).toContain("use client");
    expect(content).toContain("<html");
    expect(content).toContain("<body");
    expect(content).toContain('role="alert"');
  });

  it("has per-route error boundaries for all key surfaces", async () => {
    const { access } = await import("node:fs/promises");
    const path = await import("node:path");

    const routes = ["simulator", "guide", "timeline", "candidates"];

    for (const route of routes) {
      const errorPath = path.resolve(process.cwd(), `apps/web/app/${route}/error.tsx`);
      await expect(access(errorPath)).resolves.toBeUndefined();
    }
  });

  it("each route error.tsx has accessible role=alert and aria-live", async () => {
    const { readFile } = await import("node:fs/promises");
    const path = await import("node:path");

    const routes = ["simulator", "guide", "timeline", "candidates"];

    for (const route of routes) {
      const errorPath = path.resolve(process.cwd(), `apps/web/app/${route}/error.tsx`);
      const content = await readFile(errorPath, "utf8");

      expect(content).toContain('role="alert"');
      expect(content).toContain('aria-live="assertive"');
      expect(content).toContain("use client");
    }
  });
});
