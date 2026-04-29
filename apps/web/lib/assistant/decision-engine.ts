import type { AssistantCitation, AssistantMode, AssistantRequest } from "@/lib/ai/types";
import { getOfficialElectionDataset, getOfficialResourceById } from "@/lib/election/source-service";
import type { OfficialElectionDataset } from "@/lib/election/types";

type DeterministicDecisionKind =
  | "timeline"
  | "eligibility_steps"
  | "procedural_flow"
  | "candidate_record"
  | "myth_check"
  | "guide";

type RoutingSignalSource =
  | "intent"
  | "policy_pattern"
  | "semantic_question"
  | "timeline_context"
  | "conversation_context"
  | "fallback";

type RoutingSignal = {
  kind: DeterministicDecisionKind;
  source: RoutingSignalSource;
  score: number;
};

export interface DeterministicAssistantDecision {
  kind: DeterministicDecisionKind;
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantCitation[];
  safetyNotice: string;
}

const candidatePattern = /(candidate|affidavit|assets|criminal cases|party)/i;
const timelinePattern = /(timeline|stage|counting|result|notification|nomination)/i;
const mythPattern = /(evm|vvp|myth|hackable|tamper)/i;
const proceduralPattern = /(what happens if|missing|booth|polling day|slip|polling station)/i;
const eligibilityPattern =
  /(eligible|eligibility|register|registration|enrol|enroll|roll|epic|voter id|name check)/i;
const ambiguousFollowUpPattern =
  /^(and\s+)?(what should i do next|what do i do next|what next|what about (it|that|this)|what's next|next|then|that|this|tell me more|explain that|can you explain that|where do i go next)\b/i;
const localPollingLookupPattern =
  /(where is|where can i|nearest|how do i reach|get there|directions|navigate|route|which booth|polling station|polling booth|polling location|where.*vote|where.*poll)/i;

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
    "criminal",
    "declared",
    "nomination",
    "candidate record",
  ],
  eligibility_steps: [
    "address change",
    "electoral roll",
    "eligible",
    "enrol",
    "epic",
    "registration",
    "voter id",
    "voter list",
  ],
  guide: ["beginner", "checklist", "explain", "guide", "help", "overview", "simple"],
  myth_check: ["evm", "hack", "hoax", "myth", "rumor", "tamper", "vvpat"],
  procedural_flow: [
    "booth",
    "carry",
    "missing name",
    "polling day",
    "polling station",
    "slip",
    "what happens",
  ],
  timeline: ["campaign", "counting", "date", "notification", "phase", "result", "timeline"],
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

function buildTimelineDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  return {
    kind: "timeline",
    mode: "timeline",
    title: "Current election timeline view",
    summary:
      "This response explains the official process map and keeps the guidance tied to retrieved process milestones.",
    steps: officialElectionDataset.lifecycleStages.map(
      (stage) => `${stage.label}: ${stage.details}`,
    ),
    citations: toCitations(
      officialElectionDataset.lifecycleStages.flatMap((stage) => stage.sourceResourceIds),
    ),
    safetyNotice:
      "Timeline answers are grounded in retrieved official source records for the targeted MVP flow.",
  };
}

function buildEligibilityDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const eligibilitySection = officialElectionDataset.guideSections[0];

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
    citations: toCitations(
      eligibilitySection?.sourceResourceIds ?? ["voters-portal", "electoral-search"],
    ),
    safetyNotice: "Eligibility guidance remains procedural and does not provide political advice.",
  };
}

function needsLocalPollingContext(request: AssistantRequest) {
  if (!localPollingLookupPattern.test(request.question)) {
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
    citations: toCitations(proceduralSection?.sourceResourceIds ?? ["voters-portal", "eci-home"]),
    safetyNotice:
      "Scenario guidance is process-focused and should not be treated as political recommendation.",
  };
}

function buildCandidateDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const candidateGuide = officialElectionDataset.candidateGuides[0];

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
    citations: toCitations([candidateGuide?.sourceResourceId ?? "candidate-affidavit"]),
    safetyNotice: "Candidate answers stay neutral and do not rank or recommend candidates.",
  };
}

function buildMythDecision(): DeterministicAssistantDecision {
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
    citations: toCitations(["myth-vs-reality"]),
    safetyNotice:
      "Myth-check answers should clarify process with citations, not produce opinion or fear-driven content.",
  };
}

function buildGuideDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  return {
    kind: "guide",
    mode: "guide",
    title: "Begin with the election guide",
    summary:
      "Guide responses use retrieved section summaries and direct users toward official verification paths.",
    steps: officialElectionDataset.guideSections.map(
      (section) => `${section.title}: ${section.summary}`,
    ),
    citations: toCitations(["voters-portal", "eci-home"]),
    safetyNotice: "Guide answers are educational and should never be treated as political advice.",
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
  if (eligibilityPattern.test(question)) {
    return "eligibility_steps";
  }

  if (proceduralPattern.test(question)) {
    return "procedural_flow";
  }

  return "guide";
}

function collectPolicyPatternSignals(question: string): RoutingSignal[] {
  const signals: RoutingSignal[] = [];

  if (candidatePattern.test(question)) {
    signals.push({ kind: "candidate_record", score: 8, source: "policy_pattern" });
  }

  if (timelinePattern.test(question)) {
    signals.push({ kind: "timeline", score: 8, source: "policy_pattern" });
  }

  if (mythPattern.test(question)) {
    signals.push({ kind: "myth_check", score: 8, source: "policy_pattern" });
  }

  if (eligibilityPattern.test(question)) {
    signals.push({ kind: "eligibility_steps", score: 8, source: "policy_pattern" });
  }

  if (proceduralPattern.test(question)) {
    signals.push({ kind: "procedural_flow", score: 8, source: "policy_pattern" });
  }

  return signals;
}

function inferDecisionKindFromQuestion(question: string): DeterministicDecisionKind {
  const signals = [
    ...collectPolicyPatternSignals(question),
    ...collectSemanticQuestionSignals(question, "semantic_question"),
  ];

  return chooseRoutingKind(signals);
}

function hasQuestionSpecificRoutingSignal(question: string) {
  return collectPolicyPatternSignals(question).length > 0;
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

function countSemanticMatches(text: string, terms: string[]) {
  const normalizedText = text.toLowerCase();

  return terms.reduce(
    (count, term) => (normalizedText.includes(term.toLowerCase()) ? count + 1 : count),
    0,
  );
}

function collectSemanticQuestionSignals(
  question: string,
  source: RoutingSignalSource,
): RoutingSignal[] {
  return Object.entries(semanticRouteLexicon)
    .map(([kind, terms]) => ({
      kind: kind as DeterministicDecisionKind,
      score: countSemanticMatches(question, terms),
      source,
    }))
    .filter((signal) => signal.score > 0)
    .map((signal) => ({
      ...signal,
      score: signal.score * 2,
    }));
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
  if (signals.length === 0) {
    return "guide";
  }

  const scoreByKind = new Map<DeterministicDecisionKind, number>();

  for (const signal of signals) {
    scoreByKind.set(signal.kind, (scoreByKind.get(signal.kind) ?? 0) + signal.score);
  }

  return routingTieBreakOrder.reduce<{
    kind: DeterministicDecisionKind;
    score: number;
  }>(
    (winner, kind) => {
      const score = scoreByKind.get(kind) ?? 0;
      return score > winner.score ? { kind, score } : winner;
    },
    { kind: "guide", score: scoreByKind.get("guide") ?? 0 },
  ).kind;
}

export function classifyAssistantRoute(request: AssistantRequest) {
  const signals: RoutingSignal[] = [
    ...collectPolicyPatternSignals(request.question),
    ...collectSemanticQuestionSignals(request.question, "semantic_question"),
  ];
  const intentSignal = collectIntentSignal(request);
  const timelineContextSignal = collectTimelineContextSignal(request);
  const conversationSignal = inferDecisionKindFromConversation(request);

  if (intentSignal) {
    signals.push(intentSignal);
  }

  if (timelineContextSignal) {
    signals.push(timelineContextSignal);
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
      kind: "guide",
      score: 1,
      source: "fallback",
    });
  }

  return {
    kind: chooseRoutingKind(signals),
    signals,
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
    timeline: () => buildTimelineDecision(officialElectionDataset),
    candidate_record: () => buildCandidateDecision(officialElectionDataset),
    myth_check: () => buildMythDecision(),
    eligibility_steps: () => buildEligibilityDecision(officialElectionDataset),
    procedural_flow: () => buildProceduralDecision(officialElectionDataset, request),
    guide: () => buildGuideDecision(officialElectionDataset),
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
