"use client";

import type { AssistantResponse } from "@/lib/assistant/contracts";

export interface GuidedHelpScenario {
  id: string;
  label: string;
  context: string;
  requestSummary: string;
  response: AssistantResponse;
}

interface ScenarioTabsProps {
  scenarios: GuidedHelpScenario[];
  selectedScenarioId: string;
  onSelectScenario: (scenarioId: string) => void;
}

export function ScenarioTabs({
  scenarios,
  selectedScenarioId,
  onSelectScenario,
}: ScenarioTabsProps) {
  return (
    <div className="mt-6 grid gap-3" role="tablist" aria-label="Guided voter help scenarios">
      {scenarios.map((scenario) => {
        const selected = scenario.id === selectedScenarioId;

        return (
          <button
            key={scenario.id}
            id={`guided-help-tab-${scenario.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls="guided-help-response"
            className={[
              "rounded-[1.25rem] border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/70",
              selected
                ? "border-accent bg-accent/12 text-foreground"
                : "border-border bg-background/80 text-muted-foreground hover:bg-foreground/5",
            ].join(" ")}
            onClick={() => onSelectScenario(scenario.id)}
          >
            <span className="block font-semibold text-foreground">{scenario.label}</span>
            <span className="mt-1 block leading-6">{scenario.context}</span>
          </button>
        );
      })}
    </div>
  );
}
