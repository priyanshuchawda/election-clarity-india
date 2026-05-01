import freshnessRegistry from "@/data/official-source-freshness.json";
import { officialCandidateRecords } from "@/lib/election/candidate-records";
import { buildCivicElectionDomainModel } from "@/lib/election/domain-model";
import { officialSourceSeeds } from "@/lib/election/official-source-seeds";
import { officialTimelineRecords } from "@/lib/election/timeline-records";
import type {
  CandidateSourceGuide,
  OfficialElectionDataset,
  OfficialGuideSection,
  OfficialResource,
  OfficialSourceFreshness,
  OfficialTimelineStage,
} from "@/lib/election/types";

type FreshnessRecord =
  | string
  | {
      lastCheckedAt: string;
      lastAttemptedAt?: string;
      status: OfficialSourceFreshness["status"];
      statusCode?: number;
      checkedUrl?: string;
      contentChecksum?: string;
      contentLength?: number;
      provenance: string;
      error?: string | null;
    };

type FreshnessRegistry = {
  defaultLastCheckedAt: string;
  staleAfterDays?: number;
  resources: Record<string, FreshnessRecord>;
};

const defaultFreshnessRegistry = freshnessRegistry as FreshnessRegistry;
const STALE_DAY_DURATION_MS = 24 * 60 * 60 * 1000;
const DEFAULT_STALE_AFTER_DAYS = 30;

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
  {
    title: "Use official complaint and help channels",
    summary:
      "Complaint, intimidation, and model-code concerns should move to official ECI complaint paths instead of informal escalation.",
    sourceResourceIds: ["cvigil", "voters-portal"],
    items: [
      "Use cVIGIL or the Voter Helpline path for election malpractice complaints.",
      "Keep complaint guidance procedural and evidence-focused; do not turn it into partisan advice.",
      "For local operational help, cross-check with the relevant CEO or State Election Commission surface.",
    ],
  },
  {
    title: "Respect state and local election boundaries",
    summary:
      "National ECI sources and State Election Commission sources cover different election responsibilities, especially for local bodies.",
    sourceResourceIds: ["ceo-delhi", "ceo-maharashtra", "maharashtra-sec", "eci-home"],
    items: [
      "Use CEO/state sources for state-specific voter-service context where available.",
      "Use State Election Commission sources for local body election context when a checked official record exists.",
      "When the app lacks a checked state/local record, say so and redirect users to the official state source.",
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
  {
    slug: "complaint-help",
    label: "Complaint and voter-help channels",
    details:
      "Reports of malpractice, intimidation, and model-code issues should route to official complaint/help surfaces.",
    sourceResourceIds: ["cvigil", "voters-portal"],
  },
  {
    slug: "results-and-state-boundaries",
    label: "Results and state/local boundaries",
    details:
      "Result publication, state CEO pages, and State Election Commission pages are official surfaces with different jurisdictional scopes.",
    sourceResourceIds: ["eci-results", "ceo-delhi", "ceo-maharashtra", "maharashtra-sec"],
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
  {
    title: "Result publication context",
    description:
      "Use the official ECI results portal for result publication context when it is reachable; otherwise mark result freshness as unavailable instead of inventing outcomes.",
    sourceResourceId: "eci-results",
    availableFields: ["constituency result publication", "counting status", "result links"],
  },
];

function createLegacyFreshness(resourceId: string, value: string): OfficialSourceFreshness {
  const seed = officialSourceSeeds.find((resource) => resource.id === resourceId);

  return {
    lastCheckedAt: value,
    lastAttemptedAt: value,
    status: "manual",
    checkedUrl: seed?.url,
    provenance: "legacy-date-only-registry",
  };
}

function resolveFreshness(
  resourceId: string,
  registry: FreshnessRegistry,
): OfficialSourceFreshness {
  const rawValue = registry.resources[resourceId as keyof FreshnessRegistry["resources"]];

  if (typeof rawValue === "string") {
    return createLegacyFreshness(resourceId, rawValue);
  }

  if (rawValue) {
    return {
      lastCheckedAt: rawValue.lastCheckedAt,
      lastAttemptedAt: rawValue.lastAttemptedAt,
      status: rawValue.status,
      statusCode: rawValue.statusCode,
      checkedUrl: rawValue.checkedUrl,
      contentChecksum: rawValue.contentChecksum,
      contentLength: rawValue.contentLength,
      provenance: rawValue.provenance,
      error: rawValue.error,
    };
  }

  return createLegacyFreshness(resourceId, registry.defaultLastCheckedAt);
}

export function normalizeOfficialResources(
  registry: FreshnessRegistry = defaultFreshnessRegistry,
): OfficialResource[] {
  return officialSourceSeeds.map((seed) => {
    const freshness = resolveFreshness(seed.id, registry);

    return {
      ...seed,
      lastCheckedAt: freshness.lastCheckedAt,
      freshness,
    };
  });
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
  registry: FreshnessRegistry = defaultFreshnessRegistry,
): OfficialElectionDataset {
  const resources = normalizeOfficialResources(registry);
  const timelineRecords = officialTimelineRecords;
  const candidateRecords = officialCandidateRecords;
  const timestamps = resources
    .map((resource) => resource.lastCheckedAt)
    .sort()
    .reverse();
  const lastCheckedAt = timestamps[0] ?? registry.defaultLastCheckedAt;

  return {
    label: "Official India Election Source Registry",
    disclaimer:
      "This registry contains checked official India election sources for targeted MVP flows. It is broader than the original ECI-only seed set, but it is not a live all-India source crawler.",
    lastCheckedAt,
    resources,
    guideSections: buildGuideSections(),
    lifecycleStages: buildLifecycleStages(),
    timelineRecords,
    domainModel: buildCivicElectionDomainModel({
      generatedAt: lastCheckedAt,
      resources,
      timelineRecords,
      candidateRecords,
    }),
    candidateGuides: buildCandidateGuides(),
  };
}

const defaultOfficialElectionDataset = buildOfficialElectionDataset(defaultFreshnessRegistry);
const defaultOfficialResourceById = new Map(
  defaultOfficialElectionDataset.resources.map((resource) => [resource.id, resource]),
);

export function getOfficialElectionDataset(
  registry: FreshnessRegistry = defaultFreshnessRegistry,
): OfficialElectionDataset {
  if (registry === defaultFreshnessRegistry) {
    return defaultOfficialElectionDataset;
  }

  return buildOfficialElectionDataset(registry);
}

export function getOfficialResourceById(
  resourceId: string,
  registry: FreshnessRegistry = defaultFreshnessRegistry,
) {
  if (registry === defaultFreshnessRegistry) {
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
  const registry = options?.registry ?? defaultFreshnessRegistry;
  const staleAfterDays =
    options?.staleAfterDays ?? registry.staleAfterDays ?? DEFAULT_STALE_AFTER_DAYS;

  return normalizeOfficialResources(registry).filter((resource) => {
    const lastCheckedAt = new Date(resource.lastCheckedAt);
    const ageMs = now.getTime() - lastCheckedAt.getTime();

    return (
      resource.freshness.status === "unreachable" || ageMs > staleAfterDays * STALE_DAY_DURATION_MS
    );
  });
}

export function updateFreshnessRegistry(
  resourceIds: string[],
  refreshedAt: string,
  registry: FreshnessRegistry = defaultFreshnessRegistry,
) {
  return {
    ...registry,
    resources: Object.fromEntries(
      Object.entries(registry.resources).map(([resourceId, value]) => {
        if (!resourceIds.includes(resourceId)) {
          return [resourceId, value];
        }

        const current =
          typeof value === "string" ? createLegacyFreshness(resourceId, value) : value;

        return [
          resourceId,
          {
            ...current,
            lastCheckedAt: refreshedAt,
            lastAttemptedAt: refreshedAt,
            status: "manual" as const,
            provenance: "manual-update",
          },
        ];
      }),
    ) as FreshnessRegistry["resources"],
  };
}
