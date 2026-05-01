"use client";

import { normalizeChoice, type TimelineJurisdictionChoice } from "./timeline-utils";

type TimelineFilterPanelProps = {
  constituency: string;
  constituencyOptions: string[];
  electionId: string;
  elections: Array<{ id: string; label: string }>;
  jurisdictionChoices: TimelineJurisdictionChoice[];
  onConstituencyChoice: (stateOrUt: string, constituency: string) => void;
  onConstituencyInputChange: (constituency: string) => void;
  onElectionChange: (electionId: string) => void;
  onStateChoice: (stateOrUt: string) => void;
  onStateInputChange: (stateOrUt: string) => void;
  selectedConstituency: string;
  selectedState: string;
  stateChoices: string[];
  stateOrUt: string;
};

export function TimelineFilterPanel({
  constituency,
  constituencyOptions,
  electionId,
  elections,
  jurisdictionChoices,
  onConstituencyChoice,
  onConstituencyInputChange,
  onElectionChange,
  onStateChoice,
  onStateInputChange,
  selectedConstituency,
  selectedState,
  stateChoices,
  stateOrUt,
}: TimelineFilterPanelProps) {
  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="block text-sm font-semibold text-foreground">
          Election
          <select
            className="mt-2 w-full rounded-[1rem] border border-border bg-background px-4 py-3 text-base outline-none transition focus-visible:ring-4 focus-visible:ring-ring/60"
            value={electionId}
            onChange={(event) => onElectionChange(event.target.value)}
            aria-describedby="timeline-selection-help"
          >
            {elections.map((election) => (
              <option key={election.id} value={election.id}>
                {election.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-semibold text-foreground">
          State or UT
          <input
            className="mt-2 w-full rounded-[1rem] border border-border bg-background px-4 py-3 text-base outline-none transition focus-visible:ring-4 focus-visible:ring-ring/60"
            list="timeline-state-options"
            placeholder="India or Uttar Pradesh"
            value={stateOrUt}
            onChange={(event) => onStateInputChange(event.target.value)}
            aria-describedby="timeline-selection-help timeline-selected-summary"
          />
        </label>

        <label className="block text-sm font-semibold text-foreground">
          Constituency
          <input
            className="mt-2 w-full rounded-[1rem] border border-border bg-background px-4 py-3 text-base outline-none transition focus-visible:ring-4 focus-visible:ring-ring/60"
            list="timeline-constituency-options"
            placeholder="Varanasi"
            value={constituency}
            onChange={(event) => onConstituencyInputChange(event.target.value)}
            aria-describedby="timeline-selection-help timeline-selected-summary"
          />
        </label>
      </div>

      <datalist id="timeline-state-options">
        {stateChoices.map((state) => (
          <option key={state} value={state} />
        ))}
      </datalist>
      <datalist id="timeline-constituency-options">
        {constituencyOptions.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>

      <div
        className="mt-5 rounded-[1rem] border border-border bg-background/80 px-4 py-4"
        aria-labelledby="timeline-choice-heading"
      >
        <h2 id="timeline-choice-heading" className="text-sm font-semibold text-foreground">
          Choose from loaded jurisdictions
        </h2>
        <p id="timeline-selection-help" className="mt-2 text-sm leading-7 text-muted-foreground">
          Use these choices if you do not know the exact official spelling. Constituency choices
          update after a state or UT is selected.
        </p>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Loaded State/UT choices
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {stateChoices.map((state) => (
              <button
                key={state}
                type="button"
                className="rounded-full border border-border bg-panel px-3 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-pressed={normalizeChoice(selectedState) === normalizeChoice(state)}
                onClick={() => onStateChoice(state)}
              >
                Use State/UT: {state}
              </button>
            ))}
          </div>
        </div>

        {jurisdictionChoices.length > 0 ? (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Loaded constituency choices
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {jurisdictionChoices.map((choice) => (
                <button
                  key={`${choice.stateOrUt}-${choice.constituency}`}
                  type="button"
                  className="rounded-full border border-border bg-panel px-3 py-2 text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-pressed={
                    normalizeChoice(selectedState) === normalizeChoice(choice.stateOrUt) &&
                    normalizeChoice(selectedConstituency) === normalizeChoice(choice.constituency)
                  }
                  onClick={() => onConstituencyChoice(choice.stateOrUt, choice.constituency)}
                >
                  Use constituency: {choice.constituency}, {choice.stateOrUt}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
