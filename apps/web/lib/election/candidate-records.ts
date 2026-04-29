export type OfficialCandidateFreshnessStatus = "verified" | "stale";

export interface OfficialCandidateField {
  label: string;
  value: string;
}

export interface OfficialCandidateRecord {
  id: string;
  name: string;
  party: string;
  stateOrUt: string;
  constituency: string;
  election: string;
  resultStatus: string;
  sourceLabel: string;
  sourceUrl: string;
  affidavitPortalUrl: string;
  lastVerifiedAt: string;
  freshnessStatus: OfficialCandidateFreshnessStatus;
  fields: OfficialCandidateField[];
}

export const officialCandidateRecords: OfficialCandidateRecord[] = [
  {
    id: "pc-2024-up-varanasi-narendra-modi",
    name: "NARENDRA MODI",
    party: "Bharatiya Janata Party",
    stateOrUt: "Uttar Pradesh",
    constituency: "Varanasi",
    election: "General Election to Parliamentary Constituencies, 2024",
    resultStatus: "Result declared",
    sourceLabel: "ECI Results: Varanasi parliamentary constituency",
    sourceUrl: "https://results.eci.gov.in/PcResultGenJune2024/candidateswise-S2477.htm",
    affidavitPortalUrl: "https://affidavit.eci.gov.in/",
    lastVerifiedAt: "2026-04-29",
    freshnessStatus: "verified",
    fields: [
      { label: "Votes recorded by ECI", value: "612970" },
      { label: "Constituency number", value: "77" },
      { label: "Record type", value: "Official ECI result record" },
    ],
  },
  {
    id: "pc-2024-up-varanasi-ajay-rai",
    name: "AJAY RAI",
    party: "Indian National Congress",
    stateOrUt: "Uttar Pradesh",
    constituency: "Varanasi",
    election: "General Election to Parliamentary Constituencies, 2024",
    resultStatus: "Result declared",
    sourceLabel: "ECI Results: Varanasi parliamentary constituency",
    sourceUrl: "https://results.eci.gov.in/PcResultGenJune2024/candidateswise-S2477.htm",
    affidavitPortalUrl: "https://affidavit.eci.gov.in/",
    lastVerifiedAt: "2026-04-29",
    freshnessStatus: "verified",
    fields: [
      { label: "Votes recorded by ECI", value: "460457" },
      { label: "Constituency number", value: "77" },
      { label: "Record type", value: "Official ECI result record" },
    ],
  },
];

function normalizeSearch(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

export function filterOfficialCandidateRecords(records: OfficialCandidateRecord[], query: string) {
  const normalizedQuery = normalizeSearch(query);

  if (!normalizedQuery) {
    return records;
  }

  return records.filter((record) =>
    [
      record.name,
      record.party,
      record.stateOrUt,
      record.constituency,
      record.election,
      record.resultStatus,
    ]
      .map(normalizeSearch)
      .some((value) => value.includes(normalizedQuery)),
  );
}
