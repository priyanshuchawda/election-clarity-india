"use client";

import { useMemo, useState } from "react";

import {
  getOfficialTimelineOptions,
  resolveOfficialTimelineRecords,
  type OfficialTimelineRecord,
} from "@/lib/election/timeline-records";

import { TimelineEmptyState } from "./timeline-empty-state";
import { TimelineFilterPanel } from "./timeline-filter-panel";
import { TimelineRecordRow } from "./timeline-record-row";
import { normalizeChoice } from "./timeline-utils";

export function TimelineTracker({ records }: { records: OfficialTimelineRecord[] }) {
  const options = useMemo(() => getOfficialTimelineOptions(records), [records]);
  const [electionId, setElectionId] = useState(options.elections[0]?.id ?? "");
  const [stateOrUt, setStateOrUt] = useState("");
  const [constituency, setConstituency] = useState("");
  const selectedState = stateOrUt.trim();
  const selectedConstituency = constituency.trim();
  const selectedElectionLabel =
    options.elections.find((election) => election.id === electionId)?.label ??
    "No election selected";

  const resolution = useMemo(
    () => resolveOfficialTimelineRecords({ electionId, stateOrUt, constituency }, records),
    [constituency, electionId, records, stateOrUt],
  );
  const stateChoices = useMemo(
    () =>
      Array.from(
        new Set(
          records
            .filter((record) => !electionId || record.electionId === electionId)
            .map((record) => record.stateOrUt)
            .filter((value): value is string => !!value),
        ),
      ).sort(),
    [electionId, records],
  );
  const constituencyOptions = useMemo(() => {
    const selectedState = stateOrUt.trim().toLowerCase();

    return records
      .filter((record) => {
        if (!record.constituency) return false;
        if (!selectedState) return true;

        return record.stateOrUt?.toLowerCase().includes(selectedState);
      })
      .map((record) => record.constituency)
      .filter((value, index, values): value is string => !!value && values.indexOf(value) === index)
      .sort();
  }, [records, stateOrUt]);
  const jurisdictionChoices = useMemo(() => {
    const selectedStateKey = normalizeChoice(stateOrUt);

    return records
      .filter((record) => {
        if (!record.constituency || !record.stateOrUt) return false;
        if (!electionId || record.electionId !== electionId) return false;
        if (!selectedStateKey) return true;

        return normalizeChoice(record.stateOrUt).includes(selectedStateKey);
      })
      .map((record) => ({
        constituency: record.constituency as string,
        stateOrUt: record.stateOrUt as string,
      }))
      .filter(
        (choice, index, choices) =>
          choices.findIndex(
            (candidate) =>
              candidate.constituency === choice.constituency &&
              candidate.stateOrUt === choice.stateOrUt,
          ) === index,
      )
      .sort((left, right) =>
        `${left.stateOrUt} ${left.constituency}`.localeCompare(
          `${right.stateOrUt} ${right.constituency}`,
        ),
      );
  }, [electionId, records, stateOrUt]);

  function selectStateChoice(nextState: string) {
    setStateOrUt(nextState);
    setConstituency("");
  }

  function selectConstituencyChoice(nextState: string, nextConstituency: string) {
    setStateOrUt(nextState);
    setConstituency(nextConstituency);
  }

  return (
    <section aria-label="Official election timeline tracker" className="space-y-5">
      <div className="rounded-[1.25rem] border border-border/80 bg-panel/95 p-5">
        <TimelineFilterPanel
          constituency={constituency}
          constituencyOptions={constituencyOptions}
          electionId={electionId}
          elections={options.elections}
          jurisdictionChoices={jurisdictionChoices}
          onConstituencyChoice={selectConstituencyChoice}
          onConstituencyInputChange={setConstituency}
          onElectionChange={(nextElectionId) => {
            setElectionId(nextElectionId);
            setStateOrUt("");
            setConstituency("");
          }}
          onStateChoice={selectStateChoice}
          onStateInputChange={setStateOrUt}
          selectedConstituency={selectedConstituency}
          selectedState={selectedState}
          stateChoices={stateChoices}
          stateOrUt={stateOrUt}
        />

        <p id="timeline-selected-summary" className="mt-4 text-sm leading-7 text-muted-foreground">
          Selected relationship: {selectedElectionLabel}
          {selectedState ? `, ${selectedState}` : ", national schedule"}
          {selectedConstituency ? `, ${selectedConstituency}` : ""}.
        </p>
        <p className="mt-4 text-sm leading-7 text-muted-foreground" role="status">
          {resolution.message} {resolution.records.length} official phase
          {resolution.records.length === 1 ? "" : "s"} shown. Freshness:{" "}
          {resolution.freshnessStatus}.
        </p>
      </div>

      {resolution.records.length > 0 ? (
        <div className="grid gap-5">
          {resolution.records.map((record) => (
            <TimelineRecordRow key={record.id} record={record} />
          ))}
        </div>
      ) : (
        <TimelineEmptyState
          fallbackRecords={resolution.fallbackRecords}
          jurisdictionChoices={jurisdictionChoices}
          onConstituencyChoice={selectConstituencyChoice}
          onStateChoice={selectStateChoice}
          stateChoices={stateChoices}
        />
      )}
    </section>
  );
}
