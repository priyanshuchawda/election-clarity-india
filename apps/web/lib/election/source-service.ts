import { CANDIDATE_GUIDE_SEEDS } from "@/data/candidate-guide-seeds";
import { GUIDE_SECTION_SEEDS } from "@/data/guide-section-seeds";
import { LIFECYCLE_STAGE_SEEDS } from "@/data/lifecycle-stage-seeds";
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
