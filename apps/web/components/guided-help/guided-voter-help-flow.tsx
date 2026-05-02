"use client";

import { useMemo, useState } from "react";

import { AssistantDecisionPanel } from "./assistant-decision-panel";
import { CalendarLinksCard, type GuidedHelpCalendarLink } from "./calendar-links-card";
import { FirstTimeVoterPath } from "./first-time-voter-path";
import { NavigationBoundaryCard } from "./navigation-boundary-card";
import { ScenarioTabs, type GuidedHelpScenario } from "./scenario-tabs";
import { SemanticPreviewCard } from "./semantic-preview-card";
import { useSemanticPreview } from "./use-semantic-preview";

export type { GuidedHelpCalendarLink } from "./calendar-links-card";
export type { GuidedHelpScenario } from "./scenario-tabs";
export type { GuidedHelpSemanticPreview } from "./use-semantic-preview";

interface GuidedVoterHelpFlowProps {
  scenarios: GuidedHelpScenario[];
  semanticPreviewQuery: string;
  calendarLinks: GuidedHelpCalendarLink[];
}

export function GuidedVoterHelpFlow({
  scenarios,
  semanticPreviewQuery,
  calendarLinks,
}: GuidedVoterHelpFlowProps) {
  const [selectedScenarioId, setSelectedScenarioId] = useState(scenarios[0]?.id ?? "");
  const selectedScenario = useMemo(
    () => scenarios.find((scenario) => scenario.id === selectedScenarioId) ?? scenarios[0],
    [scenarios, selectedScenarioId],
  );
  const { semanticError, semanticLoading, semanticPreview } =
    useSemanticPreview(semanticPreviewQuery);

  if (!selectedScenario) {
    return null;
  }

  const selectedScenarioTabId = `guided-help-tab-${selectedScenario.id}`;

  return (
    <section
      aria-labelledby="guided-help-flow-heading"
      className="rounded-[2rem] border border-border/80 bg-panel/95 p-6 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)] md:p-8"
    >
      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">
            Guided Voter Help
          </p>
          <h2 id="guided-help-flow-heading" className="mt-3 font-serif text-4xl leading-tight">
            Pick user context and inspect the assistant decision.
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            These presets exercise deterministic civic routing first, then expose source confidence,
            fallback status, and official citations a judge can verify.
          </p>

          <FirstTimeVoterPath />

          <ScenarioTabs
            scenarios={scenarios}
            selectedScenarioId={selectedScenario.id}
            onSelectScenario={setSelectedScenarioId}
          />
        </div>

        <AssistantDecisionPanel labelledById={selectedScenarioTabId} scenario={selectedScenario} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <SemanticPreviewCard
          semanticError={semanticError}
          semanticLoading={semanticLoading}
          semanticPreview={semanticPreview}
          semanticPreviewQuery={semanticPreviewQuery}
        />
        <CalendarLinksCard calendarLinks={calendarLinks} />
        <NavigationBoundaryCard />
      </div>
    </section>
  );
}
