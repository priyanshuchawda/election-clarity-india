import type {
  AssistantCitation,
  AssistantMode,
  AssistantRequest,
  AssistantSourceConfidence,
} from "@/lib/ai/types";
import { getOfficialElectionDataset, getOfficialResourceById } from "@/lib/election/source-service";
import {
  resolveOfficialTimelineRecords,
  type OfficialTimelineResolution,
} from "@/lib/election/timeline-records";
import { electionTypeEducationRecords } from "@/lib/election/election-type-education";
import type { OfficialElectionDataset, OfficialTimelineRecord } from "@/lib/election/types";

type DeterministicDecisionKind =
  | "timeline"
  | "eligibility_steps"
  | "procedural_flow"
  | "candidate_record"
  | "myth_check"
  | "guide"
  | "clarification";

type RoutingSignalSource =
  | "intent"
  | "semantic_question"
  | "locale_context"
  | "jurisdiction_context"
  | "timeline_context"
  | "conversation_context"
  | "low_confidence";

type RoutingSignal = {
  kind: DeterministicDecisionKind;
  source: RoutingSignalSource;
  score: number;
  matched?: string[];
};

export interface DeterministicAssistantDecision {
  kind: DeterministicDecisionKind;
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantCitation[];
  safetyNotice: string;
  sourceConfidence: AssistantSourceConfidence;
}

const ambiguousFollowUpPattern =
  /^(and\s+)?(what should i do next|what do i do next|what next|what about (it|that|this)|what's next|next|then|that|this|tell me more|explain that|can you explain that|where do i go next)\b/i;
const LOW_CONFIDENCE_THRESHOLD = 3;

const languageLabels: Record<string, string> = {
  bn: "Bengali",
  bengali: "Bengali",
  en: "English",
  english: "English",
  gu: "Gujarati",
  gujarati: "Gujarati",
  hi: "Hindi",
  hindi: "Hindi",
  kn: "Kannada",
  kannada: "Kannada",
  ml: "Malayalam",
  malayalam: "Malayalam",
  mr: "Marathi",
  marathi: "Marathi",
  or: "Odia",
  odia: "Odia",
  pa: "Punjabi",
  punjabi: "Punjabi",
  ta: "Tamil",
  tamil: "Tamil",
  te: "Telugu",
  telugu: "Telugu",
  ur: "Urdu",
  urdu: "Urdu",
};

const semanticRouteLexicon: Record<DeterministicDecisionKind, string[]> = {
  candidate_record: [
    "affidavit",
    "asset",
    "candidate",
    "canddate",
    "criminal",
    "declared",
    "nomination",
    "candidate record",
    "party",
    "उम्मीदवार",
    "शपथपत्र",
  ],
  eligibility_steps: [
    "address change",
    "electoral roll",
    "eligible",
    "enrol",
    "enroll",
    "epic",
    "first time voter",
    "first-time voter",
    "name on the roll",
    "register",
    "registration",
    "regstration",
    "roll",
    "roll status",
    "voter id",
    "voter list",
    "matdata",
    "मतदाता",
    "नाम",
  ],
  guide: [
    "beginner",
    "checklist",
    "explain",
    "guide",
    "how do i start",
    "lok sabha",
    "vidhan sabha",
    "rajya sabha",
    "municipal",
    "overview",
    "panchayat",
    "simple",
    "start checking",
    "types of election",
    "voter status",
    "by election",
    "by-election",
  ],
  myth_check: [
    "evm",
    "ईवीएम",
    "hack",
    "hacked",
    "hoax",
    "myth",
    "rumor",
    "tamper",
    "vvpat",
    "vpat",
  ],
  procedural_flow: [
    "booth",
    "carry",
    "missing name",
    "polling day",
    "polling station",
    "slip",
    "where vote",
    "where poll",
    "मतदान",
    "पर्ची",
    "what happens",
  ],
  timeline: [
    "campaign",
    "counting",
    "date",
    "election schedule",
    "notification",
    "phase",
    "result",
    "stage",
    "process",
    "timeline",
    "चुनाव",
  ],
  clarification: [],
};

const timelinePhaseRouteHints: Record<
  NonNullable<NonNullable<AssistantRequest["timelineContext"]>["phase"]>,
  DeterministicDecisionKind
> = {
  campaign: "timeline",
  counting: "timeline",
  polling: "procedural_flow",
  registration: "eligibility_steps",
  results: "timeline",
};

const routingTieBreakOrder: DeterministicDecisionKind[] = [
  "candidate_record",
  "myth_check",
  "eligibility_steps",
  "procedural_flow",
  "timeline",
  "guide",
  "clarification",
];

const localPollingLookupTerms = [
  "where is",
  "where can i",
  "nearest",
  "how do i reach",
  "get there",
  "directions",
  "navigate",
  "route",
  "which booth",
  "polling station",
  "polling booth",
  "polling location",
  "where vote",
  "where poll",
];

const localTimelineLookupTerms = [
  "my constituency",
  "my seat",
  "my state",
  "when do i vote",
  "when is voting",
  "when is polling",
  "polling date",
  "voting date",
  "constituency vote",
];

function toCitations(resourceIds: string[]): AssistantCitation[] {
  return resourceIds
    .map((resourceId) => getOfficialResourceById(resourceId))
    .filter((resource) => resource !== undefined)
    .map((resource) => ({
      label: resource.title,
      url: resource.url,
    }));
}

function normalizeSearchText(text: string) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeSearchText(text: string) {
  return normalizeSearchText(text).split(" ").filter(Boolean);
}

function editDistanceWithin(value: string, target: string, maxDistance: number) {
  if (Math.abs(value.length - target.length) > maxDistance) {
    return false;
  }

  const previous = Array.from({ length: target.length + 1 }, (_, index) => index);

  for (let valueIndex = 1; valueIndex <= value.length; valueIndex += 1) {
    let diagonal = previous[0];
    previous[0] = valueIndex;

    for (let targetIndex = 1; targetIndex <= target.length; targetIndex += 1) {
      const insertion = previous[targetIndex] + 1;
      const deletion = previous[targetIndex - 1] + 1;
      const substitution = diagonal + (value[valueIndex - 1] === target[targetIndex - 1] ? 0 : 1);

      diagonal = previous[targetIndex];
      previous[targetIndex] = Math.min(insertion, deletion, substitution);
    }
  }

  return previous[target.length] <= maxDistance;
}

function isFuzzyTokenMatch(token: string, term: string) {
  if (term.length < 5 || token.length < 4) {
    return false;
  }

  return editDistanceWithin(token, term, term.length >= 8 ? 2 : 1);
}

function collectTermMatches(text: string, terms: string[]) {
  const normalizedText = normalizeSearchText(text);
  const tokens = tokenizeSearchText(text);

  return terms.filter((term) => {
    const normalizedTerm = normalizeSearchText(term);

    if (!normalizedTerm) {
      return false;
    }

    if (normalizedTerm.includes(" ")) {
      return normalizedText.includes(normalizedTerm);
    }

    return tokens.some(
      (token) => token === normalizedTerm || isFuzzyTokenMatch(token, normalizedTerm),
    );
  });
}

function uniqueCitations(citations: AssistantCitation[]) {
  return Array.from(
    new Map(citations.map((citation) => [citation.url.trim().toLowerCase(), citation])).values(),
  );
}

function timelineRecordsToCitations(resolution: OfficialTimelineResolution): AssistantCitation[] {
  const recordCitations = [...resolution.records, ...resolution.fallbackRecords].map((record) => ({
    label: record.sourceLabel,
    url: record.sourceUrl,
  }));

  return uniqueCitations(recordCitations.length > 0 ? recordCitations : toCitations(["eci-home"]));
}

function buildSourceConfidence(args: {
  status: AssistantSourceConfidence["status"];
  label: string;
  detail: string;
  checkedAt?: string;
  citations: AssistantCitation[];
}): AssistantSourceConfidence {
  return {
    status: args.status,
    label: args.label,
    detail: args.detail,
    checkedAt: args.checkedAt,
    citationUrls: args.citations.map((citation) => citation.url),
  };
}

function buildGenericSourceConfidence(citations: AssistantCitation[]): AssistantSourceConfidence {
  return buildSourceConfidence({
    status: "generic",
    label: "Generic official guidance",
    detail:
      "This answer uses official source records but is not tied to a specific state, constituency, or live local notice.",
    citations,
  });
}

function buildFreshSourceConfidence(
  citations: AssistantCitation[],
  checkedAt: string,
): AssistantSourceConfidence {
  return buildSourceConfidence({
    status: "fresh",
    label: "Fresh official source match",
    detail: "The answer is tied to verified official records for the selected workflow.",
    checkedAt,
    citations,
  });
}

function buildTimelineSourceConfidence(
  resolution: OfficialTimelineResolution,
  citations: AssistantCitation[],
): AssistantSourceConfidence {
  const checkedAt =
    resolution.records[0]?.lastVerifiedAt ?? resolution.fallbackRecords[0]?.lastVerifiedAt;

  if (resolution.status === "missing_jurisdiction") {
    return buildSourceConfidence({
      status: "jurisdiction_mismatch",
      label: "Jurisdiction needed",
      detail:
        "The request names local election context without enough jurisdiction detail to safely match an official record.",
      checkedAt,
      citations,
    });
  }

  if (resolution.status === "no_data") {
    return buildSourceConfidence({
      status: "unavailable",
      label: "No official local record loaded",
      detail: resolution.message,
      checkedAt,
      citations,
    });
  }

  if (resolution.freshnessStatus === "stale") {
    return buildSourceConfidence({
      status: "stale",
      label: "Stale source risk",
      detail:
        "At least one matched official record is stale or unverified, so confirm the source before acting.",
      checkedAt,
      citations,
    });
  }

  if (!resolution.requestedJurisdiction) {
    return buildGenericSourceConfidence(citations);
  }

  return buildFreshSourceConfidence(citations, checkedAt ?? "");
}

function needsTimelineJurisdictionContext(request: AssistantRequest) {
  if (collectTermMatches(request.question, localTimelineLookupTerms).length === 0) {
    return false;
  }

  return !request.timelineContext?.stateOrUt && !request.timelineContext?.constituency;
}

function buildTimelineRecordStep(record: OfficialTimelineResolution["records"][number]) {
  return `${record.dateLabel} — ${record.phaseName} (${record.status}): ${record.summary} Source: ${record.sourceLabel}; last verified ${record.lastVerifiedAt}; freshness ${record.freshnessStatus}.`;
}

function getTimelineConflictKey(record: OfficialTimelineRecord) {
  return [
    record.electionId,
    record.stateOrUt ?? "national",
    record.constituency ?? "all",
    record.phaseCode,
  ].join("|");
}

function getTimelineRecordConflictWarnings(records: OfficialTimelineRecord[]) {
  const recordsByPhase = new Map<string, OfficialTimelineRecord[]>();

  for (const record of records) {
    const key = getTimelineConflictKey(record);
    recordsByPhase.set(key, [...(recordsByPhase.get(key) ?? []), record]);
  }

  return Array.from(recordsByPhase.values()).flatMap((phaseRecords) => {
    if (phaseRecords.length < 2) {
      return [];
    }

    const uniqueDates = new Set(phaseRecords.map((record) => record.startDate));
    const uniqueStatuses = new Set(phaseRecords.map((record) => record.status));

    if (uniqueDates.size <= 1 && uniqueStatuses.size <= 1) {
      return [];
    }

    const jurisdiction =
      phaseRecords[0]?.constituency ?? phaseRecords[0]?.stateOrUt ?? "the national schedule";
    const phaseName = phaseRecords[0]?.phaseName ?? phaseRecords[0]?.phaseCode ?? "timeline phase";
    const sourceList = phaseRecords
      .map((record) => `${record.dateLabel} from ${record.sourceLabel}`)
      .join("; ");

    return [
      `Conflicting official timeline records are loaded for ${jurisdiction} ${phaseName}: ${sourceList}. Verify the cited ECI source before acting on this date.`,
    ];
  });
}

function buildConflictingTimelineSourceConfidence(
  resolution: OfficialTimelineResolution,
  citations: AssistantCitation[],
) {
  return buildSourceConfidence({
    status: "stale",
    label: "Conflicting official timeline records",
    detail:
      "Matched official records disagree for the same timeline phase, so confirm the cited source before acting.",
    checkedAt: resolution.records[0]?.lastVerifiedAt,
    citations,
  });
}

function buildTimelineDecision(
  officialElectionDataset: OfficialElectionDataset,
  request: AssistantRequest,
): DeterministicAssistantDecision {
  if (needsTimelineJurisdictionContext(request)) {
    const nationalResolution = resolveOfficialTimelineRecords(
      { electionId: "lok-sabha-2024" },
      officialElectionDataset.domainModel.phases,
    );
    const citations = timelineRecordsToCitations(nationalResolution);

    return {
      kind: "timeline",
      mode: "timeline",
      title: "Share your state or constituency for local timeline dates",
      summary:
        "Local timeline questions need jurisdiction before the assistant can safely identify polling or result dates.",
      steps: [
        "Tell me the state or UT, and add the constituency when the question depends on a specific seat.",
        "Until then, use the national schedule below only as a broad reference, not as your local polling date.",
        ...nationalResolution.records.slice(0, 3).map(buildTimelineRecordStep),
      ],
      citations,
      safetyNotice:
        "Timeline guidance must stay tied to the official jurisdiction record instead of guessing local dates.",
      sourceConfidence: buildSourceConfidence({
        status: "jurisdiction_mismatch",
        label: "Jurisdiction needed",
        detail: "This local timeline answer is generic until a state or constituency is supplied.",
        checkedAt: nationalResolution.records[0]?.lastVerifiedAt,
        citations,
      }),
    };
  }

  const resolution = resolveOfficialTimelineRecords(
    {
      electionId: "lok-sabha-2024",
      stateOrUt: request.timelineContext?.stateOrUt,
      constituency: request.timelineContext?.constituency,
    },
    officialElectionDataset.domainModel.phases,
  );
  const citations = timelineRecordsToCitations(resolution);

  if (resolution.status === "missing_jurisdiction") {
    return {
      kind: "timeline",
      mode: "timeline",
      title: "Add state or UT for constituency timeline lookup",
      summary: resolution.message,
      steps: [
        "Share both state or UT and constituency before relying on a seat-level timeline.",
        ...resolution.fallbackRecords.slice(0, 3).map(buildTimelineRecordStep),
      ],
      citations,
      safetyNotice:
        "Timeline guidance must stay tied to the official jurisdiction record instead of guessing local dates.",
      sourceConfidence: buildTimelineSourceConfidence(resolution, citations),
    };
  }

  if (resolution.status === "no_data") {
    return {
      kind: "timeline",
      mode: "timeline",
      title: "No loaded official timeline for that jurisdiction",
      summary: resolution.message,
      steps: [
        "Use the cited ECI schedule source before acting on local dates.",
        "Try a nearby official jurisdiction label only if it matches the state or constituency name exactly.",
        ...resolution.fallbackRecords.slice(0, 3).map(buildTimelineRecordStep),
      ],
      citations,
      safetyNotice:
        "No-data timeline states should degrade visibly instead of inventing local election dates.",
      sourceConfidence: buildTimelineSourceConfidence(resolution, citations),
    };
  }

  const conflictWarnings = getTimelineRecordConflictWarnings(resolution.records);
  const hasConflictingTimelineRecords = conflictWarnings.length > 0;

  return {
    kind: "timeline",
    mode: "timeline",
    title: resolution.requestedJurisdiction
      ? `Official timeline for ${resolution.requestedJurisdiction}`
      : "Official national election timeline",
    summary: `${resolution.message} Freshness: ${
      hasConflictingTimelineRecords ? "conflicting source records" : resolution.freshnessStatus
    }.`,
    steps: [...conflictWarnings, ...resolution.records.map(buildTimelineRecordStep)],
    citations,
    safetyNotice: hasConflictingTimelineRecords
      ? "Conflicting timeline records should be treated as a verification warning, not a final local date."
      : "Timeline answers are grounded in retrieved official schedule and result records.",
    sourceConfidence: hasConflictingTimelineRecords
      ? buildConflictingTimelineSourceConfidence(resolution, citations)
      : buildTimelineSourceConfidence(resolution, citations),
  };
}

function buildEligibilityDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const eligibilitySection = officialElectionDataset.guideSections[0];
  const citations = toCitations(
    eligibilitySection?.sourceResourceIds ?? ["voters-portal", "electoral-search"],
  );

  return {
    kind: "eligibility_steps",
    mode: "guide",
    title: "Eligibility and roll-check steps",
    summary:
      "This guidance follows retrieved eligibility records so users can verify status through official voter-service workflows.",
    steps: eligibilitySection?.items ?? [
      "Use Electoral Search to confirm whether your name appears in the roll.",
      "Use the Voters' Services Portal for official service steps.",
      "Treat unofficial eligibility claims as unverified until official portals confirm them.",
    ],
    citations,
    safetyNotice: "Eligibility guidance remains procedural and does not provide political advice.",
    sourceConfidence: buildFreshSourceConfidence(citations, officialElectionDataset.lastCheckedAt),
  };
}

function needsLocalPollingContext(request: AssistantRequest) {
  if (collectTermMatches(request.question, localPollingLookupTerms).length === 0) {
    return false;
  }

  return !request.timelineContext?.stateOrUt || !request.timelineContext?.constituency;
}

function buildProceduralDecision(
  officialElectionDataset: OfficialElectionDataset,
  request: AssistantRequest,
): DeterministicAssistantDecision {
  const proceduralSection = officialElectionDataset.guideSections[1];
  const needsPollingContext = needsLocalPollingContext(request);
  const citations = toCitations(
    proceduralSection?.sourceResourceIds ?? ["voters-portal", "eci-home"],
  );
  const contextClarificationStep = needsPollingContext
    ? [
        "First, tell me your state or UT and constituency so I can keep any polling-location guidance tied to the right official jurisdiction instead of guessing.",
      ]
    : [];

  return {
    kind: "procedural_flow",
    mode: "scenario",
    title: needsPollingContext
      ? "Share your jurisdiction before a polling-location lookup"
      : "A step-by-step answer for a common voter scenario",
    summary: needsPollingContext
      ? "This local polling question needs state or UT and constituency context before the assistant can safely point to location guidance."
      : "This response follows retrieved polling-day and escalation records so users can act safely when process confusion occurs.",
    steps: [
      ...contextClarificationStep,
      "Pause and verify the exact issue rather than guessing from memory or hearsay.",
      ...(proceduralSection?.items ?? [
        "Review polling information through official ECI services before travelling.",
        "Carry accepted identification and follow official booth procedures.",
        "If unresolved, ask polling staff or official support channels for escalation.",
      ]),
    ],
    citations,
    safetyNotice:
      "Scenario guidance is process-focused and should not be treated as political recommendation.",
    sourceConfidence: needsPollingContext
      ? buildSourceConfidence({
          status: "jurisdiction_mismatch",
          label: "Jurisdiction needed",
          detail:
            "Polling-location guidance needs state or UT and constituency before source confidence can be local.",
          checkedAt: officialElectionDataset.lastCheckedAt,
          citations,
        })
      : buildFreshSourceConfidence(citations, officialElectionDataset.lastCheckedAt),
  };
}

function buildCandidateDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const candidateGuide = officialElectionDataset.candidateGuides[0];
  const citations = toCitations([candidateGuide?.sourceResourceId ?? "candidate-affidavit"]);

  return {
    kind: "candidate_record",
    mode: "candidate_record",
    title: "How to inspect candidate records",
    summary:
      "The decision engine routes candidate questions to retrieved inspection records instead of ranking or persuasion.",
    steps: [
      "Use the official affidavit portal for declared candidate fields.",
      "Check source-side filing records before relying on third-party summaries.",
      "Treat candidate data as inspection context, not endorsement guidance.",
    ],
    citations,
    safetyNotice: "Candidate answers stay neutral and do not rank or recommend candidates.",
    sourceConfidence: buildFreshSourceConfidence(citations, officialElectionDataset.lastCheckedAt),
  };
}

function buildMythDecision(): DeterministicAssistantDecision {
  const citations = toCitations(["myth-vs-reality"]);
  const officialElectionDataset = getOfficialElectionDataset();

  return {
    kind: "myth_check",
    mode: "myth_check",
    title: "Process myths should be checked against official references",
    summary:
      "Questions about EVM or VVPAT should be handled as neutral clarification requests, not as rumor amplification.",
    steps: [
      "Start with official election references instead of viral claims.",
      "Separate the process question from political argument or persuasion.",
      "Look for the official explanation page before accepting a forwarded claim as true.",
    ],
    citations,
    safetyNotice:
      "Myth-check answers should clarify process with citations, not produce opinion or fear-driven content.",
    sourceConfidence: buildFreshSourceConfidence(citations, officialElectionDataset.lastCheckedAt),
  };
}

function buildGuideDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const citations = [
    ...toCitations(["voters-portal", "eci-home"]),
    ...Array.from(
      new Map(
        electionTypeEducationRecords
          .flatMap((record) => record.citations)
          .map((citation) => [citation.url, { label: citation.label, url: citation.url }]),
      ).values(),
    ),
  ];
  const electionTypeSteps = electionTypeEducationRecords.map(
    (record) => `${record.name}: ${record.plainLanguageRole} Boundary: ${record.dataBoundary}`,
  );

  return {
    kind: "guide",
    mode: "guide",
    title: "Begin with the election guide",
    summary:
      "Guide responses use retrieved section summaries, election-type education, and direct users toward official verification paths.",
    steps: [
      ...officialElectionDataset.guideSections.map(
        (section) => `${section.title}: ${section.summary}`,
      ),
      ...electionTypeSteps,
    ],
    citations,
    safetyNotice: "Guide answers are educational and should never be treated as political advice.",
    sourceConfidence: buildGenericSourceConfidence(citations),
  };
}

function buildClarificationDecision(): DeterministicAssistantDecision {
  const citations = toCitations(["voters-portal", "eci-home"]);

  return {
    kind: "clarification",
    mode: "guide",
    title: "Tell me which election task you want help with",
    summary:
      "I need one more detail before choosing a source-backed route, so I do not guess from a low-confidence question.",
    steps: [
      "Ask about one concrete task: voter status, election timeline, candidate affidavits, EVM/VVPAT myths, or a polling-day issue.",
      "Add your state or UT and constituency when the question depends on a local election context.",
      "I will keep the answer neutral and cite the official source records used for the chosen route.",
    ],
    citations,
    safetyNotice:
      "Clarification keeps the assistant from inventing context or giving political advice.",
    sourceConfidence: buildGenericSourceConfidence(citations),
  };
}

function inferDecisionKindFromIntent(
  intent: AssistantRequest["intent"],
): DeterministicDecisionKind | null {
  if (intent === "timeline") return "timeline";
  if (intent === "candidate_record") return "candidate_record";
  if (intent === "myth_check") return "myth_check";
  if (intent === "scenario") return "procedural_flow";
  return null;
}

function inferGuideIntentDecisionKind(question: string): DeterministicDecisionKind {
  return inferDecisionKindFromQuestion(question);
}

function collectQuestionSignals(question: string, source: RoutingSignalSource): RoutingSignal[] {
  return Object.entries(semanticRouteLexicon)
    .map(([kind, terms]) => {
      const matched = collectTermMatches(question, terms);

      return {
        kind: kind as DeterministicDecisionKind,
        source,
        matched,
        score: kind === "guide" ? matched.length : matched.length * 3,
      };
    })
    .filter((signal) => signal.score > 0);
}

function inferDecisionKindFromQuestion(question: string): DeterministicDecisionKind {
  const signals = collectQuestionSignals(question, "semantic_question");

  return chooseRoutingKind(signals);
}

function hasQuestionSpecificRoutingSignal(question: string) {
  return collectQuestionSignals(question, "semantic_question").some(
    (signal) => signal.kind !== "guide",
  );
}

function buildConversationSearchText(request: AssistantRequest) {
  const historyText =
    request.conversationHistory
      ?.slice(-4)
      .map((turn) => turn.message)
      .join(" ") ?? "";

  return `${historyText} ${request.question}`.trim();
}

function inferDecisionKindFromConversation(request: AssistantRequest): RoutingSignal | null {
  if (!request.conversationHistory?.length) {
    return null;
  }

  const questionHasSignal = hasQuestionSpecificRoutingSignal(request.question);
  const isAmbiguousFollowUp = ambiguousFollowUpPattern.test(request.question.trim());

  if (questionHasSignal && !isAmbiguousFollowUp) {
    return null;
  }

  const conversationKind = inferDecisionKindFromQuestion(buildConversationSearchText(request));

  return conversationKind === "guide"
    ? null
    : {
        kind: conversationKind,
        score: isAmbiguousFollowUp ? 7 : 4,
        source: "conversation_context",
      };
}

function collectTimelineContextSignal(request: AssistantRequest): RoutingSignal | null {
  const phase = request.timelineContext?.phase;

  if (!phase) {
    return null;
  }

  return {
    kind: timelinePhaseRouteHints[phase],
    score: 4,
    source: "timeline_context",
  };
}

function collectJurisdictionSignal(request: AssistantRequest): RoutingSignal | null {
  if (!request.timelineContext?.stateOrUt && !request.timelineContext?.constituency) {
    return null;
  }

  const questionSignals = collectQuestionSignals(request.question, "semantic_question");
  const hasCandidateSignal = questionSignals.some((signal) => signal.kind === "candidate_record");
  const hasPollingSignal = questionSignals.some((signal) => signal.kind === "procedural_flow");

  if (hasCandidateSignal) {
    return {
      kind: "candidate_record",
      score: 2,
      source: "jurisdiction_context",
      matched: [request.timelineContext.constituency ?? request.timelineContext.stateOrUt ?? ""],
    };
  }

  if (hasPollingSignal || request.timelineContext.phase === "polling") {
    return {
      kind: "procedural_flow",
      score: 2,
      source: "jurisdiction_context",
      matched: [request.timelineContext.constituency ?? request.timelineContext.stateOrUt ?? ""],
    };
  }

  return null;
}

function collectLocaleSignal(request: AssistantRequest): RoutingSignal | null {
  const language = normalizePreferredLanguage(request.userConstraints?.language);

  if (!language || language === "English") {
    return null;
  }

  const questionKind = inferDecisionKindFromQuestion(request.question);

  if (questionKind === "guide" || questionKind === "clarification") {
    return null;
  }

  return {
    kind: questionKind,
    score: 1,
    source: "locale_context",
    matched: [language],
  };
}

function collectIntentSignal(request: AssistantRequest): RoutingSignal | null {
  const intentKind = inferDecisionKindFromIntent(request.intent);

  if (!intentKind) {
    return null;
  }

  return {
    kind: intentKind,
    score: 12,
    source: "intent",
  };
}

function chooseRoutingKind(signals: RoutingSignal[]) {
  return rankRoutingSignals(signals).kind;
}

function rankRoutingSignals(signals: RoutingSignal[]) {
  if (signals.length === 0) {
    return {
      kind: "clarification" as const,
      score: 0,
      runnerUpScore: 0,
      confidence: 0,
    };
  }

  const scoreByKind = new Map<DeterministicDecisionKind, number>();

  for (const signal of signals) {
    scoreByKind.set(signal.kind, (scoreByKind.get(signal.kind) ?? 0) + signal.score);
  }

  const ranked = routingTieBreakOrder.reduce<{
    kind: DeterministicDecisionKind;
    score: number;
  }>(
    (winner, kind) => {
      const score = scoreByKind.get(kind) ?? 0;
      return score > winner.score ? { kind, score } : winner;
    },
    { kind: "guide", score: -1 },
  );
  const runnerUpScore = routingTieBreakOrder
    .filter((kind) => kind !== ranked.kind)
    .reduce((score, kind) => Math.max(score, scoreByKind.get(kind) ?? 0), 0);

  return {
    ...ranked,
    runnerUpScore,
    confidence: ranked.score - runnerUpScore,
  };
}

export function classifyAssistantRoute(request: AssistantRequest) {
  const signals: RoutingSignal[] = collectQuestionSignals(request.question, "semantic_question");
  const intentSignal = collectIntentSignal(request);
  const timelineContextSignal = collectTimelineContextSignal(request);
  const jurisdictionSignal = collectJurisdictionSignal(request);
  const localeSignal = collectLocaleSignal(request);
  const conversationSignal = inferDecisionKindFromConversation(request);

  if (intentSignal) {
    signals.push(intentSignal);
  }

  if (timelineContextSignal) {
    signals.push(timelineContextSignal);
  }

  if (jurisdictionSignal) {
    signals.push(jurisdictionSignal);
  }

  if (localeSignal) {
    signals.push(localeSignal);
  }

  if (conversationSignal) {
    signals.push(conversationSignal);
  }

  if ((request.intent === "guide" || request.intent === "general") && signals.length === 0) {
    signals.push({
      kind: inferGuideIntentDecisionKind(request.question),
      score: 2,
      source: "intent",
    });
  }

  if (signals.length === 0) {
    signals.push({
      kind: "clarification",
      score: 1,
      source: "low_confidence",
      matched: ["no route signal"],
    });
  }

  const ranked = rankRoutingSignals(signals);
  const shouldClarify =
    ranked.kind === "guide" &&
    request.intent !== "guide" &&
    request.intent !== "general" &&
    ranked.score < LOW_CONFIDENCE_THRESHOLD;

  if (shouldClarify) {
    signals.push({
      kind: "clarification",
      score: LOW_CONFIDENCE_THRESHOLD,
      source: "low_confidence",
      matched: [`score ${ranked.score}`],
    });
  }

  const finalRanked = rankRoutingSignals(signals);

  return {
    kind: finalRanked.kind,
    signals,
    confidence: finalRanked.confidence,
    topScore: finalRanked.score,
    runnerUpScore: finalRanked.runnerUpScore,
    explanation: signals.map((signal) => ({
      kind: signal.kind,
      source: signal.source,
      score: signal.score,
      matched: signal.matched ?? [],
    })),
  };
}

function inferDecisionKind(request: AssistantRequest): DeterministicDecisionKind {
  return classifyAssistantRoute(request).kind;
}

function normalizePreferredLanguage(language: string | undefined) {
  if (!language) {
    return null;
  }

  const normalized = language.trim().toLowerCase();
  return languageLabels[normalized] ?? language.trim();
}

function describeAccessibilityNeeds(accessibilityNeeds: string[] | undefined) {
  const needs = accessibilityNeeds?.map((need) => need.trim()).filter(Boolean);

  if (!needs?.length) {
    return null;
  }

  return needs.join(", ");
}

function capStepsForRequest(steps: string[], request: AssistantRequest) {
  const requestedMaxSteps = request.userConstraints?.maxSteps;
  const styleMaxSteps = request.userConstraints?.responseStyle === "concise" ? 3 : undefined;
  const maxSteps =
    typeof requestedMaxSteps === "number"
      ? Math.min(requestedMaxSteps, styleMaxSteps ?? requestedMaxSteps)
      : styleMaxSteps;

  return maxSteps ? steps.slice(0, maxSteps) : steps;
}

function withRequestContext(
  decision: DeterministicAssistantDecision,
  request: AssistantRequest,
): DeterministicAssistantDecision {
  const userConstraints = request.userConstraints;

  if (!userConstraints) {
    return decision;
  }

  const preferredLanguage = normalizePreferredLanguage(userConstraints.language);
  const accessibilityNeeds = describeAccessibilityNeeds(userConstraints.accessibilityNeeds);
  const contextNotes: string[] = [];
  let steps = [...decision.steps];

  if (userConstraints.responseStyle === "concise") {
    contextNotes.push("Kept concise by request.");
  }

  if (userConstraints.responseStyle === "detailed") {
    contextNotes.push("Expanded with verification context by request.");
    steps = [
      ...steps,
      "After each step, compare the result with the cited official source before acting on it.",
    ];
  }

  if (preferredLanguage && preferredLanguage !== "English") {
    contextNotes.push(`Language preference: shape wording for ${preferredLanguage}.`);
  }

  if (accessibilityNeeds) {
    contextNotes.push(
      `Accessibility preference: use ordered, plain-language steps suitable for ${accessibilityNeeds}.`,
    );
  }

  steps = capStepsForRequest(steps, request);

  return {
    ...decision,
    summary: [decision.summary, ...contextNotes].join(" "),
    steps,
  };
}

export function buildDeterministicAssistantDecision(
  request: AssistantRequest,
  officialElectionDataset: OfficialElectionDataset = getOfficialElectionDataset(),
): DeterministicAssistantDecision {
  const kind = inferDecisionKind(request);
  const builders: Record<DeterministicDecisionKind, () => DeterministicAssistantDecision> = {
    timeline: () => buildTimelineDecision(officialElectionDataset, request),
    candidate_record: () => buildCandidateDecision(officialElectionDataset),
    myth_check: () => buildMythDecision(),
    eligibility_steps: () => buildEligibilityDecision(officialElectionDataset),
    procedural_flow: () => buildProceduralDecision(officialElectionDataset, request),
    guide: () => buildGuideDecision(officialElectionDataset),
    clarification: () => buildClarificationDecision(),
  };

  return withRequestContext(builders[kind](), request);
}

export function getAssistantMode(question: string): AssistantMode {
  const decision = buildDeterministicAssistantDecision({
    contractVersion: "1",
    question,
  });

  return decision.mode;
}
