import type {
  CivicCitation,
  CivicElection,
  CivicElectionDeadline,
  CivicElectionDomainModel,
  CivicFreshnessState,
  CivicJurisdiction,
  CivicOfficialNotice,
  CivicPollingWorkflow,
  OfficialCandidateRecord,
  OfficialResource,
  OfficialTimelineRecord,
} from "@/lib/election/types";

export interface BuildCivicElectionDomainModelInput {
  generatedAt: string;
  resources: OfficialResource[];
  timelineRecords: OfficialTimelineRecord[];
  candidateRecords: OfficialCandidateRecord[];
}

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

function uniqueById<T extends { id: string }>(items: T[]) {
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
}

function citationIdFromUrl(url: string) {
  return `citation-${slugify(url.replace(/^https?:\/\//, ""))}`;
}

function sourceTypeForUrl(url: string): CivicCitation["sourceType"] {
  if (url.includes("affidavit.eci.gov.in")) return "candidate_affidavit";
  if (url.includes("results.eci.gov.in")) return "result_record";
  if (url.includes("elections24.eci.gov.in")) return "official_notice";
  return "official_registry";
}

function buildCitations({
  resources,
  timelineRecords,
  candidateRecords,
}: Omit<BuildCivicElectionDomainModelInput, "generatedAt">): CivicCitation[] {
  return uniqueById([
    ...resources.map((resource) => ({
      id: citationIdFromUrl(resource.url),
      label: resource.title,
      url: resource.url,
      sourceType: "official_registry" as const,
    })),
    ...timelineRecords.map((record) => ({
      id: citationIdFromUrl(record.sourceUrl),
      label: record.sourceLabel,
      url: record.sourceUrl,
      sourceType: sourceTypeForUrl(record.sourceUrl),
    })),
    ...candidateRecords.flatMap((record) => [
      {
        id: citationIdFromUrl(record.sourceUrl),
        label: record.sourceLabel,
        url: record.sourceUrl,
        sourceType: "result_record" as const,
      },
      {
        id: citationIdFromUrl(record.affidavitPortalUrl),
        label: "Candidate Affidavit Portal",
        url: record.affidavitPortalUrl,
        sourceType: "candidate_affidavit" as const,
      },
    ]),
  ]);
}

function buildJurisdictions(
  timelineRecords: OfficialTimelineRecord[],
  candidateRecords: OfficialCandidateRecord[],
): CivicJurisdiction[] {
  const isPresentString = (value: string | undefined): value is string => !!value;
  const stateNames = new Set([
    ...timelineRecords.map((record) => record.stateOrUt).filter(isPresentString),
    ...candidateRecords.map((record) => record.stateOrUt),
  ]);
  const constituencyRecords = new Map<string, { name: string; stateOrUt: string }>();

  for (const record of [...timelineRecords, ...candidateRecords]) {
    if (!record.constituency || !record.stateOrUt) continue;
    constituencyRecords.set(`${record.stateOrUt}:${record.constituency}`, {
      name: record.constituency,
      stateOrUt: record.stateOrUt,
    });
  }

  return uniqueById([
    {
      id: "jurisdiction-india",
      name: "India",
      kind: "country" as const,
    },
    ...Array.from(stateNames, (name) => ({
      id: `jurisdiction-${slugify(name)}`,
      name,
      kind: "state_or_ut" as const,
      parentId: "jurisdiction-india",
    })),
    ...Array.from(constituencyRecords.values(), (record) => ({
      id: `jurisdiction-${slugify(record.stateOrUt)}-${slugify(record.name)}`,
      name: record.name,
      kind: "constituency" as const,
      parentId: `jurisdiction-${slugify(record.stateOrUt)}`,
    })),
  ]);
}

function buildConstituencies(
  timelineRecords: OfficialTimelineRecord[],
  candidateRecords: OfficialCandidateRecord[],
) {
  const byKey = new Map<string, { name: string; stateOrUt: string; electionIds: Set<string> }>();

  for (const record of timelineRecords) {
    if (!record.constituency || !record.stateOrUt) continue;
    const key = `${record.stateOrUt}:${record.constituency}`;
    const current = byKey.get(key) ?? {
      name: record.constituency,
      stateOrUt: record.stateOrUt,
      electionIds: new Set<string>(),
    };
    current.electionIds.add(record.electionId);
    byKey.set(key, current);
  }

  for (const record of candidateRecords) {
    const key = `${record.stateOrUt}:${record.constituency}`;
    const current = byKey.get(key) ?? {
      name: record.constituency,
      stateOrUt: record.stateOrUt,
      electionIds: new Set<string>(),
    };
    current.electionIds.add(slugify(record.election));
    byKey.set(key, current);
  }

  return Array.from(byKey.values(), (record) => ({
    id: `constituency-${slugify(record.stateOrUt)}-${slugify(record.name)}`,
    name: record.name,
    stateOrUt: record.stateOrUt,
    jurisdictionId: `jurisdiction-${slugify(record.stateOrUt)}-${slugify(record.name)}`,
    electionIds: Array.from(record.electionIds).sort(),
  }));
}

function buildElections(
  timelineRecords: OfficialTimelineRecord[],
  candidateRecords: OfficialCandidateRecord[],
): CivicElection[] {
  const timelineElectionIds = new Map(
    timelineRecords.map((record) => [record.electionId, record.electionName]),
  );

  return Array.from(timelineElectionIds, ([id, name]) => {
    const phases = timelineRecords.filter((record) => record.electionId === id);
    const candidates = candidateRecords.filter((record) =>
      slugify(record.election).includes("2024"),
    );
    const jurisdictionIds = new Set<string>(["jurisdiction-india"]);

    for (const phase of phases) {
      if (phase.stateOrUt) jurisdictionIds.add(`jurisdiction-${slugify(phase.stateOrUt)}`);
      if (phase.stateOrUt && phase.constituency) {
        jurisdictionIds.add(
          `jurisdiction-${slugify(phase.stateOrUt)}-${slugify(phase.constituency)}`,
        );
      }
    }

    return {
      id,
      name,
      level: "national",
      jurisdictionIds: Array.from(jurisdictionIds),
      phaseIds: phases.map((phase) => phase.id),
      candidateIds: candidates.map((candidate) => candidate.id),
      citationIds: Array.from(new Set(phases.map((phase) => citationIdFromUrl(phase.sourceUrl)))),
    };
  });
}

function buildDeadlines(timelineRecords: OfficialTimelineRecord[]): CivicElectionDeadline[] {
  return timelineRecords.map((record) => ({
    id: `deadline-${record.id}`,
    electionId: record.electionId,
    jurisdictionId:
      record.stateOrUt && record.constituency
        ? `jurisdiction-${slugify(record.stateOrUt)}-${slugify(record.constituency)}`
        : record.stateOrUt
          ? `jurisdiction-${slugify(record.stateOrUt)}`
          : "jurisdiction-india",
    phaseId: record.id,
    label: record.phaseName,
    date: record.startDate,
    status: record.status,
    citationIds: [citationIdFromUrl(record.sourceUrl)],
  }));
}

function buildFreshness({
  resources,
  timelineRecords,
  candidateRecords,
}: Omit<BuildCivicElectionDomainModelInput, "generatedAt">): CivicFreshnessState[] {
  return [
    ...resources.map((resource) => ({
      ownerType: "source" as const,
      ownerId: resource.id,
      status: resource.freshness.status,
      lastVerifiedAt: resource.freshness.lastCheckedAt,
      provenance: resource.freshness.provenance,
      reason: resource.freshness.error ?? undefined,
    })),
    ...timelineRecords.map((record) => ({
      ownerType: "phase" as const,
      ownerId: record.id,
      status: record.freshnessStatus,
      lastVerifiedAt: record.lastVerifiedAt,
      provenance: "official-timeline-record",
      reason: record.freshnessReason,
    })),
    ...candidateRecords.map((record) => ({
      ownerType: "candidate" as const,
      ownerId: record.id,
      status: record.freshnessStatus,
      lastVerifiedAt: record.lastVerifiedAt,
      provenance: "official-candidate-record",
      reason: record.resultStatus,
    })),
  ];
}

function buildOfficialNotices(timelineRecords: OfficialTimelineRecord[]): CivicOfficialNotice[] {
  return uniqueById(
    timelineRecords.map((record) => ({
      id: `notice-${slugify(record.sourceLabel)}`,
      electionId: record.electionId,
      label: record.sourceLabel,
      url: record.sourceUrl,
      noticeType: record.phaseCode === "results" ? ("result" as const) : ("schedule" as const),
      citationIds: [citationIdFromUrl(record.sourceUrl)],
      freshnessIds: [`phase:${record.id}`],
    })),
  );
}

function buildPollingWorkflows(
  timelineRecords: OfficialTimelineRecord[],
  resources: OfficialResource[],
): CivicPollingWorkflow[] {
  const voterServiceSourceIds = resources
    .filter((resource) => resource.category === "voter_services" || resource.category === "search")
    .map((resource) => resource.id);
  const electionIds = Array.from(new Set(timelineRecords.map((record) => record.electionId)));

  return electionIds.map((electionId) => ({
    id: `workflow-${electionId}-polling-readiness`,
    electionId,
    jurisdictionId: "jurisdiction-india",
    title: "Polling readiness workflow",
    steps: [
      "Confirm roll presence through official voter-service records.",
      "Check the applicable phase or constituency date before travelling.",
      "Use official notices and service portals when local data is missing or stale.",
    ],
    sourceIds: voterServiceSourceIds,
    citationIds: voterServiceSourceIds.map((sourceId) => {
      const resource = resources.find((candidate) => candidate.id === sourceId);
      return resource ? citationIdFromUrl(resource.url) : sourceId;
    }),
  }));
}

export function buildCivicElectionDomainModel({
  generatedAt,
  resources,
  timelineRecords,
  candidateRecords,
}: BuildCivicElectionDomainModelInput): CivicElectionDomainModel {
  return {
    schemaVersion: "civic-election-domain/v1",
    generatedAt,
    elections: buildElections(timelineRecords, candidateRecords),
    jurisdictions: buildJurisdictions(timelineRecords, candidateRecords),
    constituencies: buildConstituencies(timelineRecords, candidateRecords),
    phases: timelineRecords,
    deadlines: buildDeadlines(timelineRecords),
    candidates: candidateRecords,
    sources: resources,
    citations: buildCitations({ resources, timelineRecords, candidateRecords }),
    freshness: buildFreshness({ resources, timelineRecords, candidateRecords }),
    officialNotices: buildOfficialNotices(timelineRecords),
    pollingWorkflows: buildPollingWorkflows(timelineRecords, resources),
  };
}

export function findCivicDomainModelGaps(model: CivicElectionDomainModel) {
  const electionIds = new Set(model.elections.map((election) => election.id));
  const jurisdictionIds = new Set(model.jurisdictions.map((jurisdiction) => jurisdiction.id));
  const citationIds = new Set(model.citations.map((citation) => citation.id));
  const gaps: string[] = [];

  for (const deadline of model.deadlines) {
    if (!electionIds.has(deadline.electionId)) {
      gaps.push(`deadline:${deadline.id}:missing-election`);
    }
    if (deadline.jurisdictionId && !jurisdictionIds.has(deadline.jurisdictionId)) {
      gaps.push(`deadline:${deadline.id}:missing-jurisdiction`);
    }
    for (const citationId of deadline.citationIds) {
      if (!citationIds.has(citationId)) {
        gaps.push(`deadline:${deadline.id}:missing-citation:${citationId}`);
      }
    }
  }

  for (const constituency of model.constituencies) {
    if (!jurisdictionIds.has(constituency.jurisdictionId)) {
      gaps.push(`constituency:${constituency.id}:missing-jurisdiction`);
    }
  }

  for (const workflow of model.pollingWorkflows) {
    if (!electionIds.has(workflow.electionId)) {
      gaps.push(`workflow:${workflow.id}:missing-election`);
    }
    for (const citationId of workflow.citationIds) {
      if (!citationIds.has(citationId)) {
        gaps.push(`workflow:${workflow.id}:missing-citation:${citationId}`);
      }
    }
  }

  return gaps;
}
