import type {
  CandidateSourceGuide,
  OfficialElectionDataset,
  OfficialGuideSection,
  OfficialResource,
  OfficialTimelineStage,
} from "@/lib/election/types";

const lastCheckedAt = "2026-04-21";
const guideSectionsSeed: OfficialGuideSection[] = [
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

const lifecycleStagesSeed: OfficialTimelineStage[] = [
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

const candidateGuidesSeed: CandidateSourceGuide[] = [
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

const sourceSeeds = [
  {
    id: "voters-portal",
    title: "Voters' Services Portal",
    category: "voter_services",
    url: "https://voters.eci.gov.in/",
    description:
      "Official voter-services entry point for registration-related actions, awareness, and service navigation.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "electoral-search",
    title: "Electoral Search",
    category: "search",
    url: "https://electoralsearch.eci.gov.in/",
    description:
      "Official search interface for checking voter-roll presence and related electoral-search workflows.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "candidate-affidavit",
    title: "Candidate Affidavit Portal",
    category: "candidate",
    url: "https://affidavit.eci.gov.in/",
    description:
      "Official source for candidate affidavit lookup and declared candidate information.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "myth-vs-reality",
    title: "ECI Myth vs Reality",
    category: "myth",
    url: "https://www.eci.gov.in/mythvsreality/",
    description:
      "Official clarification page used to address common election-process myths and misinformation themes.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "eci-home",
    title: "Election Commission of India",
    category: "eci",
    url: "https://www.eci.gov.in/",
    description:
      "Official top-level source for election notices, process information, and commission updates.",
    sourceLabel: "Election Commission of India",
  },
] as const satisfies Omit<OfficialResource, "lastCheckedAt">[];

function normalizeOfficialResources(): OfficialResource[] {
  return sourceSeeds.map((seed) => ({
    ...seed,
    lastCheckedAt,
  }));
}

function buildGuideSections(): OfficialGuideSection[] {
  return guideSectionsSeed.map((section) => ({
    ...section,
    sourceResourceIds: [...section.sourceResourceIds],
    items: [...section.items],
  }));
}

function buildLifecycleStages(): OfficialTimelineStage[] {
  return lifecycleStagesSeed.map((stage) => ({
    ...stage,
    sourceResourceIds: [...stage.sourceResourceIds],
  }));
}

function buildCandidateGuides(): CandidateSourceGuide[] {
  return candidateGuidesSeed.map((guide) => ({
    ...guide,
    availableFields: [...guide.availableFields],
  }));
}

export const officialElectionDataset: OfficialElectionDataset = {
  label: "Official India Election Source Registry",
  disclaimer:
    "This phase replaces mock-facing guidance with normalized official ECI source records for targeted MVP flows.",
  lastCheckedAt,
  resources: normalizeOfficialResources(),
  guideSections: buildGuideSections(),
  lifecycleStages: buildLifecycleStages(),
  candidateGuides: buildCandidateGuides(),
};

export function getOfficialResourceById(resourceId: string) {
  return officialElectionDataset.resources.find((resource) => resource.id === resourceId);
}
