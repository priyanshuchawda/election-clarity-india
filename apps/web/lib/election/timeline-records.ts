import type { OfficialTimelineFreshnessStatus, OfficialTimelineRecord } from "@/lib/election/types";

export type {
  OfficialTimelineFreshnessStatus,
  OfficialTimelineRecord,
  OfficialTimelineStatus,
} from "@/lib/election/types";

export interface OfficialTimelineSelection {
  electionId?: string;
  stateOrUt?: string;
  constituency?: string;
}

export type OfficialTimelineResolutionStatus = "matched" | "missing_jurisdiction" | "no_data";

export interface OfficialTimelineResolution {
  status: OfficialTimelineResolutionStatus;
  records: OfficialTimelineRecord[];
  fallbackRecords: OfficialTimelineRecord[];
  message: string;
  freshnessStatus: OfficialTimelineFreshnessStatus;
  requestedJurisdiction?: string;
}

const lokSabha2024ScheduleUrl = "https://elections24.eci.gov.in/docs/press-note-no-23.pdf";
const lokSabha2024ResultsUrl = "https://results.eci.gov.in/PcResultGenJune2024/index.htm";
const verifiedAt = "2026-04-29";
const stateAssemblyVerifiedAt = "2026-05-01";

const lokSabhaSource = {
  sourceLabel: "ECI Press Note 23, General Elections 2024",
  sourceUrl: lokSabha2024ScheduleUrl,
  lastVerifiedAt: verifiedAt,
  freshnessStatus: "verified" as const,
  freshnessReason: "Verified from the ECI published General Election 2024 schedule source.",
};

const lokSabhaResultSource = {
  sourceLabel: "ECI Lok Sabha Election Results 2024",
  sourceUrl: lokSabha2024ResultsUrl,
  lastVerifiedAt: verifiedAt,
  freshnessStatus: "verified" as const,
  freshnessReason: "Verified from the official ECI parliamentary result publication.",
};

const andhraAssemblySource = {
  sourceLabel: "ECI Andhra Pradesh Assembly Election 2024 schedule",
  sourceUrl: "https://elections24.eci.gov.in/election-details-andhra.html",
  lastVerifiedAt: stateAssemblyVerifiedAt,
  freshnessStatus: "verified" as const,
  freshnessReason:
    "Verified from the ECI General Election 2024 microsite for Andhra Pradesh Legislative Assembly schedule.",
};

const arunachalAssemblySource = {
  sourceLabel: "ECI Arunachal Pradesh Assembly Election 2024 schedule",
  sourceUrl: "https://elections24.eci.gov.in/election-details-arunachal.html",
  lastVerifiedAt: stateAssemblyVerifiedAt,
  freshnessStatus: "verified" as const,
  freshnessReason:
    "Verified from the ECI General Election 2024 microsite for Arunachal Pradesh Legislative Assembly schedule, including revised counting date.",
};

const sikkimAssemblySource = {
  sourceLabel: "ECI Sikkim Assembly Election 2024 schedule",
  sourceUrl: "https://elections24.eci.gov.in/election-details-sikkim.html",
  lastVerifiedAt: stateAssemblyVerifiedAt,
  freshnessStatus: "verified" as const,
  freshnessReason:
    "Verified from the ECI General Election 2024 microsite for Sikkim Legislative Assembly schedule, including revised counting date.",
};

const odishaAssemblySource = {
  sourceLabel: "ECI Odisha Assembly Election 2024 schedule",
  sourceUrl: "https://elections24.eci.gov.in/election-details-odisa.html",
  lastVerifiedAt: stateAssemblyVerifiedAt,
  freshnessStatus: "verified" as const,
  freshnessReason:
    "Verified from the ECI General Election 2024 microsite for Odisha Legislative Assembly phase schedule.",
};

export const officialTimelineRecords: OfficialTimelineRecord[] = [
  {
    id: "ge-2024-national-announcement",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "national",
    phaseCode: "announcement",
    phaseName: "Election schedule announcement",
    dateLabel: "16 March 2024",
    startDate: "2024-03-16",
    status: "completed",
    summary: "The Election Commission announced the national parliamentary schedule.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-national-phase-1",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "national",
    phaseCode: "polling",
    phaseName: "Phase 1 polling",
    dateLabel: "19 April 2024",
    startDate: "2024-04-19",
    status: "completed",
    summary: "First polling phase in the official seven-phase national schedule.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-national-phase-2",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "national",
    phaseCode: "polling",
    phaseName: "Phase 2 polling",
    dateLabel: "26 April 2024",
    startDate: "2024-04-26",
    status: "completed",
    summary: "Second polling phase in the official national schedule.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-national-phase-3",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "national",
    phaseCode: "polling",
    phaseName: "Phase 3 polling",
    dateLabel: "7 May 2024",
    startDate: "2024-05-07",
    status: "completed",
    summary: "Third polling phase in the official national schedule.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-national-phase-4",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "national",
    phaseCode: "polling",
    phaseName: "Phase 4 polling",
    dateLabel: "13 May 2024",
    startDate: "2024-05-13",
    status: "completed",
    summary: "Fourth polling phase in the official national schedule.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-national-phase-5",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "national",
    phaseCode: "polling",
    phaseName: "Phase 5 polling",
    dateLabel: "20 May 2024",
    startDate: "2024-05-20",
    status: "completed",
    summary: "Fifth polling phase in the official national schedule.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-national-phase-6",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "national",
    phaseCode: "polling",
    phaseName: "Phase 6 polling",
    dateLabel: "25 May 2024",
    startDate: "2024-05-25",
    status: "completed",
    summary: "Sixth polling phase in the official national schedule.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-national-phase-7",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "national",
    phaseCode: "polling",
    phaseName: "Phase 7 polling",
    dateLabel: "1 June 2024",
    startDate: "2024-06-01",
    status: "completed",
    summary: "Final polling phase before counting.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-national-counting",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "national",
    phaseCode: "counting",
    phaseName: "Counting of votes",
    dateLabel: "4 June 2024",
    startDate: "2024-06-04",
    status: "completed",
    summary: "Official counting date for the national parliamentary schedule.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-up-phase-7",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "state",
    stateOrUt: "Uttar Pradesh",
    phaseCode: "polling",
    phaseName: "Uttar Pradesh phase 7 polling",
    dateLabel: "1 June 2024",
    startDate: "2024-06-01",
    status: "completed",
    summary: "The selected Uttar Pradesh sample is tied to the final parliamentary polling phase.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-up-varanasi-poll",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "local",
    stateOrUt: "Uttar Pradesh",
    constituency: "Varanasi",
    phaseCode: "polling",
    phaseName: "Varanasi parliamentary constituency polling",
    dateLabel: "1 June 2024",
    startDate: "2024-06-01",
    status: "completed",
    summary: "Varanasi voted in the final phase of the 2024 parliamentary election schedule.",
    ...lokSabhaSource,
  },
  {
    id: "ge-2024-up-varanasi-results",
    electionId: "lok-sabha-2024",
    electionName: "General Election to Lok Sabha 2024",
    electionLevel: "local",
    stateOrUt: "Uttar Pradesh",
    constituency: "Varanasi",
    phaseCode: "results",
    phaseName: "Varanasi result publication",
    dateLabel: "4 June 2024",
    startDate: "2024-06-04",
    status: "completed",
    summary:
      "The parliamentary result record for Varanasi was published in the ECI results system.",
    ...lokSabhaResultSource,
  },
  {
    id: "ap-assembly-2024-polling",
    electionId: "andhra-pradesh-assembly-2024",
    electionName: "General Election to Legislative Assembly of Andhra Pradesh 2024",
    electionLevel: "state",
    stateOrUt: "Andhra Pradesh",
    phaseCode: "polling",
    phaseName: "Andhra Pradesh assembly polling",
    dateLabel: "13 May 2024",
    startDate: "2024-05-13",
    status: "completed",
    summary: "All 175 Andhra Pradesh Assembly constituencies voted in one phase.",
    ...andhraAssemblySource,
  },
  {
    id: "ap-assembly-2024-counting",
    electionId: "andhra-pradesh-assembly-2024",
    electionName: "General Election to Legislative Assembly of Andhra Pradesh 2024",
    electionLevel: "state",
    stateOrUt: "Andhra Pradesh",
    phaseCode: "counting",
    phaseName: "Andhra Pradesh assembly counting",
    dateLabel: "4 June 2024",
    startDate: "2024-06-04",
    status: "completed",
    summary: "Counting date listed by ECI for the Andhra Pradesh Assembly election.",
    ...andhraAssemblySource,
  },
  {
    id: "arunachal-assembly-2024-polling",
    electionId: "arunachal-pradesh-assembly-2024",
    electionName: "General Election to Legislative Assembly of Arunachal Pradesh 2024",
    electionLevel: "state",
    stateOrUt: "Arunachal Pradesh",
    phaseCode: "polling",
    phaseName: "Arunachal Pradesh assembly polling",
    dateLabel: "19 April 2024",
    startDate: "2024-04-19",
    status: "completed",
    summary: "All 60 Arunachal Pradesh Assembly constituencies voted in one phase.",
    ...arunachalAssemblySource,
  },
  {
    id: "arunachal-assembly-2024-counting",
    electionId: "arunachal-pradesh-assembly-2024",
    electionName: "General Election to Legislative Assembly of Arunachal Pradesh 2024",
    electionLevel: "state",
    stateOrUt: "Arunachal Pradesh",
    phaseCode: "counting",
    phaseName: "Arunachal Pradesh assembly counting",
    dateLabel: "2 June 2024",
    startDate: "2024-06-02",
    status: "completed",
    summary: "ECI revised the Assembly counting date for Arunachal Pradesh to 2 June 2024.",
    ...arunachalAssemblySource,
  },
  {
    id: "sikkim-assembly-2024-polling",
    electionId: "sikkim-assembly-2024",
    electionName: "General Election to Legislative Assembly of Sikkim 2024",
    electionLevel: "state",
    stateOrUt: "Sikkim",
    phaseCode: "polling",
    phaseName: "Sikkim assembly polling",
    dateLabel: "19 April 2024",
    startDate: "2024-04-19",
    status: "completed",
    summary: "All 32 Sikkim Assembly constituencies voted in one phase.",
    ...sikkimAssemblySource,
  },
  {
    id: "sikkim-assembly-2024-counting",
    electionId: "sikkim-assembly-2024",
    electionName: "General Election to Legislative Assembly of Sikkim 2024",
    electionLevel: "state",
    stateOrUt: "Sikkim",
    phaseCode: "counting",
    phaseName: "Sikkim assembly counting",
    dateLabel: "2 June 2024",
    startDate: "2024-06-02",
    status: "completed",
    summary: "ECI revised the Assembly counting date for Sikkim to 2 June 2024.",
    ...sikkimAssemblySource,
  },
  {
    id: "odisha-assembly-2024-phase-1",
    electionId: "odisha-assembly-2024",
    electionName: "General Election to Legislative Assembly of Odisha 2024",
    electionLevel: "state",
    stateOrUt: "Odisha",
    phaseCode: "polling",
    phaseName: "Odisha assembly phase 1 polling",
    dateLabel: "13 May 2024",
    startDate: "2024-05-13",
    status: "completed",
    summary: "First Odisha Assembly polling phase covering 28 Assembly constituencies.",
    ...odishaAssemblySource,
  },
  {
    id: "odisha-assembly-2024-phase-2",
    electionId: "odisha-assembly-2024",
    electionName: "General Election to Legislative Assembly of Odisha 2024",
    electionLevel: "state",
    stateOrUt: "Odisha",
    phaseCode: "polling",
    phaseName: "Odisha assembly phase 2 polling",
    dateLabel: "20 May 2024",
    startDate: "2024-05-20",
    status: "completed",
    summary: "Second Odisha Assembly polling phase covering 35 Assembly constituencies.",
    ...odishaAssemblySource,
  },
  {
    id: "odisha-assembly-2024-phase-3",
    electionId: "odisha-assembly-2024",
    electionName: "General Election to Legislative Assembly of Odisha 2024",
    electionLevel: "state",
    stateOrUt: "Odisha",
    phaseCode: "polling",
    phaseName: "Odisha assembly phase 3 polling",
    dateLabel: "25 May 2024",
    startDate: "2024-05-25",
    status: "completed",
    summary: "Third Odisha Assembly polling phase covering 42 Assembly constituencies.",
    ...odishaAssemblySource,
  },
  {
    id: "odisha-assembly-2024-phase-4",
    electionId: "odisha-assembly-2024",
    electionName: "General Election to Legislative Assembly of Odisha 2024",
    electionLevel: "state",
    stateOrUt: "Odisha",
    phaseCode: "polling",
    phaseName: "Odisha assembly phase 4 polling",
    dateLabel: "1 June 2024",
    startDate: "2024-06-01",
    status: "completed",
    summary: "Fourth Odisha Assembly polling phase covering 42 Assembly constituencies.",
    ...odishaAssemblySource,
  },
];

function normalizeTimelineSearch(value: string | undefined) {
  return (value ?? "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function includesNormalized(value: string | undefined, query: string | undefined) {
  const normalizedQuery = normalizeTimelineSearch(query);

  return normalizedQuery.length === 0 || normalizeTimelineSearch(value).includes(normalizedQuery);
}

function equalsNormalized(value: string | undefined, query: string | undefined) {
  const normalizedQuery = normalizeTimelineSearch(query);

  return normalizedQuery.length === 0 || normalizeTimelineSearch(value) === normalizedQuery;
}

function sortTimelineRecords(records: OfficialTimelineRecord[]) {
  return [...records].sort((left, right) => {
    const dateOrder = left.startDate.localeCompare(right.startDate);
    if (dateOrder !== 0) return dateOrder;

    return left.phaseName.localeCompare(right.phaseName);
  });
}

function summarizeFreshness(records: OfficialTimelineRecord[]): OfficialTimelineFreshnessStatus {
  if (records.length === 0) {
    return "unavailable";
  }

  return records.some((record) => record.freshnessStatus !== "verified") ? "stale" : "verified";
}

function describeJurisdiction(selection: OfficialTimelineSelection) {
  const constituency = selection.constituency?.trim();
  const stateOrUt = selection.stateOrUt?.trim();

  if (constituency && stateOrUt) {
    return `${constituency}, ${stateOrUt}`;
  }

  return constituency || stateOrUt;
}

export function filterOfficialTimelineRecords(records: OfficialTimelineRecord[], query: string) {
  const normalizedQuery = normalizeTimelineSearch(query);

  if (!normalizedQuery) {
    return records;
  }

  return records.filter((record) =>
    [
      record.electionName,
      record.stateOrUt,
      record.constituency,
      record.phaseName,
      record.dateLabel,
      record.status,
      record.sourceLabel,
    ]
      .map(normalizeTimelineSearch)
      .some((value) => value.includes(normalizedQuery)),
  );
}

export function resolveOfficialTimelineRecords(
  selection: OfficialTimelineSelection,
  records: OfficialTimelineRecord[] = officialTimelineRecords,
): OfficialTimelineResolution {
  const electionScopedRecords = records.filter((record) =>
    equalsNormalized(record.electionId, selection.electionId),
  );
  const fallbackRecords = sortTimelineRecords(
    electionScopedRecords.filter((record) => record.electionLevel === "national"),
  );
  const requestedJurisdiction = describeJurisdiction(selection);

  if (selection.constituency && !selection.stateOrUt) {
    return {
      status: "missing_jurisdiction",
      records: [],
      fallbackRecords,
      requestedJurisdiction,
      freshnessStatus: summarizeFreshness(fallbackRecords),
      message:
        "Share the state or UT with the constituency so the tracker can avoid matching the wrong seat.",
    };
  }

  if (!selection.stateOrUt && !selection.constituency) {
    return {
      status: "matched",
      records: fallbackRecords,
      fallbackRecords,
      freshnessStatus: summarizeFreshness(fallbackRecords),
      message: "Showing the national official schedule because no local jurisdiction is selected.",
    };
  }

  const stateRecords = electionScopedRecords.filter((record) =>
    includesNormalized(record.stateOrUt, selection.stateOrUt),
  );
  const localRecords = selection.constituency
    ? stateRecords.filter((record) =>
        includesNormalized(record.constituency, selection.constituency),
      )
    : [];
  const matchedRecords = localRecords.length > 0 ? localRecords : stateRecords;

  if (matchedRecords.length === 0) {
    return {
      status: "no_data",
      records: [],
      fallbackRecords,
      requestedJurisdiction,
      freshnessStatus: "unavailable",
      message: `No verified timeline record is loaded for ${requestedJurisdiction}. Use the ECI source links below before acting on local dates.`,
    };
  }

  const sortedRecords = sortTimelineRecords(matchedRecords);

  return {
    status: "matched",
    records: sortedRecords,
    fallbackRecords,
    requestedJurisdiction,
    freshnessStatus: summarizeFreshness(sortedRecords),
    message: `Showing official timeline records for ${requestedJurisdiction}.`,
  };
}

export function getOfficialTimelineOptions(records: OfficialTimelineRecord[]) {
  const elections = Array.from(
    new Map(records.map((record) => [record.electionId, record.electionName])).entries(),
    ([id, label]) => ({ id, label }),
  );
  const states = Array.from(
    new Set(records.map((record) => record.stateOrUt).filter((value): value is string => !!value)),
  ).sort();
  const constituencies = Array.from(
    new Set(
      records.map((record) => record.constituency).filter((value): value is string => !!value),
    ),
  ).sort();

  return {
    elections,
    states,
    constituencies,
  };
}
