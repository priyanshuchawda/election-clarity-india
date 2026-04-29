import freshnessRegistry from "@/data/official-source-freshness.json";
import { officialSourceSeeds } from "@/lib/election/official-source-seeds";
import type {
  CandidateSourceGuide,
  OfficialElectionDataset,
  OfficialGuideSection,
  OfficialResource,
  OfficialTimelineStage,
} from "@/lib/election/types";

type FreshnessRegistry = typeof freshnessRegistry;
const STALE_DAY_DURATION_MS = 24 * 60 * 60 * 1000;

const GUIDE_SECTION_SEEDS: OfficialGuideSection[] = [
  {
    title: "Check your voter status before polling day",
    summary:
      "Use official voter-service and search portals to confirm your details early instead of relying on forwarded messages or assumptions.",
    sourceResourceIds: ["voters-portal", "electoral-search"],
    items: [
      "Use the Electoral Search workflow to confirm whether your name appears in the roll.",
      "Use the Voters' Services Portal when you need official guidance on voter-related service flows.",
      "Treat unofficial booth or status claims as unverified until they match the official portals.",
    ],
  },
  {
    title: "Prepare for the polling-station visit",
    summary:
      "The product now points users to the real official service surfaces and explains the booth-day process in simple language.",
    sourceResourceIds: ["voters-portal", "eci-home"],
    items: [
      "Review your polling information through official ECI services before travelling.",
      "Carry accepted identification and follow the official booth process rather than relying on hearsay.",
      "If something seems wrong on polling day, ask staff and escalate through official channels instead of guessing.",
    ],
  },
  {
    title: "Check official explanations for process doubts",
    summary:
      "When questions drift toward myths or confusion about EVM/VVPAT, the guide should direct users to official clarifications first.",
    sourceResourceIds: ["myth-vs-reality"],
    items: [
      "Use the Myth vs Reality page before repeating a process claim.",
      "Separate election-process explanation from political persuasion or rumor.",
      "Use citations as the confidence layer, not confidence in the model alone.",
    ],
  },
];

const LIFECYCLE_STAGE_SEEDS: OfficialTimelineStage[] = [
  {
    slug: "roll-check",
    label: "Electoral roll and voter-service checks",
    details:
      "Before any polling-day action, voters should verify roll presence and service details through official voter-service surfaces.",
    sourceResourceIds: ["voters-portal", "electoral-search"],
  },
  {
    slug: "notification-and-process",
    label: "Election notices and process awareness",
    details:
      "The commission site is the official top-level source for notices, process updates, and election information.",
    sourceResourceIds: ["eci-home"],
  },
  {
    slug: "candidate-records",
    label: "Candidate filing visibility",
    details:
      "Candidate affidavit records should be checked through the official affidavit portal instead of summaries without source links.",
    sourceResourceIds: ["candidate-affidavit"],
  },
  {
    slug: "polling-day",
    label: "Polling-day execution",
    details:
      "Booth-day guidance should stay procedural and direct users back to official information paths when confusion arises.",
    sourceResourceIds: ["voters-portal", "eci-home"],
  },
  {
    slug: "myth-check",
    label: "Myth clarification and process trust checks",
    details:
      "Questions about EVM/VVPAT and election mechanics should be checked against official myth-clarification references.",
    sourceResourceIds: ["myth-vs-reality"],
  },
];

const CANDIDATE_GUIDE_SEEDS: CandidateSourceGuide[] = [
  {
    title: "Candidate affidavit lookup",
    description:
      "Use the official affidavit portal when you want candidate-level declared information instead of ranked or opinionated summaries.",
    sourceResourceId: "candidate-affidavit",
    availableFields: [
      "declared criminal cases",
      "declared assets and liabilities",
      "education",
      "profession",
    ],
  },
  {
    title: "Election Commission context",
    description:
      "Use the main commission site and voter-service portals for surrounding process context before and after candidate lookup.",
    sourceResourceId: "eci-home",
    availableFields: ["official notices", "process information", "service links"],
  },
];

function resolveLastCheckedAt(resourceId: string, registry: FreshnessRegistry) {
  return (
    registry.resources[resourceId as keyof FreshnessRegistry["resources"]] ??
    registry.defaultLastCheckedAt
  );
}

export function normalizeOfficialResources(
  registry: FreshnessRegistry = freshnessRegistry,
): OfficialResource[] {
  return officialSourceSeeds.map((seed) => ({
    ...seed,
    lastCheckedAt: resolveLastCheckedAt(seed.id, registry),
  }));
}

function buildGuideSections(): OfficialGuideSection[] {
  return GUIDE_SECTION_SEEDS.map((section) => ({
    ...section,
    sourceResourceIds: [...section.sourceResourceIds],
    items: [...section.items],
  }));
}

function buildLifecycleStages(): OfficialTimelineStage[] {
  return LIFECYCLE_STAGE_SEEDS.map((stage) => ({
    ...stage,
    sourceResourceIds: [...stage.sourceResourceIds],
  }));
}

function buildCandidateGuides(): CandidateSourceGuide[] {
  return CANDIDATE_GUIDE_SEEDS.map((guide) => ({
    ...guide,
    availableFields: [...guide.availableFields],
  }));
}

function buildOfficialElectionDataset(
  registry: FreshnessRegistry = freshnessRegistry,
): OfficialElectionDataset {
  const resources = normalizeOfficialResources(registry);
  const timestamps = resources
    .map((resource) => resource.lastCheckedAt)
    .sort()
    .reverse();

  return {
    label: "Official India Election Source Registry",
    disclaimer:
      "This phase replaces mock-facing guidance with normalized official ECI source records for targeted MVP flows.",
    lastCheckedAt: timestamps[0] ?? registry.defaultLastCheckedAt,
    resources,
    guideSections: buildGuideSections(),
    lifecycleStages: buildLifecycleStages(),
    candidateGuides: buildCandidateGuides(),
  };
}

const defaultOfficialElectionDataset = buildOfficialElectionDataset(freshnessRegistry);
const defaultOfficialResourceById = new Map(
  defaultOfficialElectionDataset.resources.map((resource) => [resource.id, resource]),
);

export function getOfficialElectionDataset(
  registry: FreshnessRegistry = freshnessRegistry,
): OfficialElectionDataset {
  if (registry === freshnessRegistry) {
    return defaultOfficialElectionDataset;
  }

  return buildOfficialElectionDataset(registry);
}

export function getOfficialResourceById(
  resourceId: string,
  registry: FreshnessRegistry = freshnessRegistry,
) {
  if (registry === freshnessRegistry) {
    return defaultOfficialResourceById.get(resourceId);
  }

  return getOfficialElectionDataset(registry).resources.find(
    (resource) => resource.id === resourceId,
  );
}

export function getStaleOfficialResources(options?: {
  now?: Date;
  staleAfterDays?: number;
  registry?: FreshnessRegistry;
}) {
  const now = options?.now ?? new Date();
  const staleAfterDays = options?.staleAfterDays ?? 30;
  const registry = options?.registry ?? freshnessRegistry;

  return normalizeOfficialResources(registry).filter((resource) => {
    const lastCheckedAt = new Date(resource.lastCheckedAt);
    const ageMs = now.getTime() - lastCheckedAt.getTime();

    return ageMs > staleAfterDays * STALE_DAY_DURATION_MS;
  });
}

export function updateFreshnessRegistry(
  resourceIds: string[],
  refreshedAt: string,
  registry: FreshnessRegistry = freshnessRegistry,
) {
  return {
    ...registry,
    resources: Object.fromEntries(
      Object.entries(registry.resources).map(([resourceId, value]) => [
        resourceId,
        resourceIds.includes(resourceId) ? refreshedAt : value,
      ]),
    ) as FreshnessRegistry["resources"],
  };
}
