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
      "This response explains the official process map and keeps the guidance tied to source-backed process milestones.",
    steps: officialElectionDataset.lifecycleStages.map(
      (stage) => `${stage.label}: ${stage.details}`,
    ),
    citations: toCitations(
      officialElectionDataset.lifecycleStages.flatMap((stage) => stage.sourceResourceIds),
    ),
    safetyNotice:
      "Timeline answers are grounded in official source records for the targeted MVP flow.",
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
      "This guidance follows a deterministic eligibility checklist so users can verify status through official voter-service workflows.",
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

function buildProceduralDecision(
  officialElectionDataset: OfficialElectionDataset,
): DeterministicAssistantDecision {
  const proceduralSection = officialElectionDataset.guideSections[1];

  return {
    kind: "procedural_flow",
    mode: "scenario",
    title: "A step-by-step answer for a common voter scenario",
    summary:
      "This response follows deterministic polling-day and escalation steps so users can act safely when process confusion occurs.",
    steps: [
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
      "The decision engine routes candidate questions to deterministic inspection steps instead of ranking or persuasion.",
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
      "Guide responses use deterministic section summaries and direct users toward official verification paths.",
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

function inferDecisionKindFromQuestion(question: string): DeterministicDecisionKind {
  if (candidatePattern.test(question)) return "candidate_record";
  if (timelinePattern.test(question)) return "timeline";
  if (mythPattern.test(question)) return "myth_check";
  if (eligibilityPattern.test(question)) return "eligibility_steps";
  if (proceduralPattern.test(question)) return "procedural_flow";

  return "guide";
}

function hasQuestionSpecificRoutingSignal(question: string) {
  return (
    candidatePattern.test(question) ||
    timelinePattern.test(question) ||
    mythPattern.test(question) ||
    eligibilityPattern.test(question) ||
    proceduralPattern.test(question)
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

function inferDecisionKindFromConversation(
  request: AssistantRequest,
): DeterministicDecisionKind | null {
  if (!request.conversationHistory?.length) {
    return null;
  }

  const questionHasSignal = hasQuestionSpecificRoutingSignal(request.question);
  const isAmbiguousFollowUp = ambiguousFollowUpPattern.test(request.question.trim());

  if (questionHasSignal && !isAmbiguousFollowUp) {
    return null;
  }

  const conversationKind = inferDecisionKindFromQuestion(buildConversationSearchText(request));

  return conversationKind === "guide" ? null : conversationKind;
}

function inferDecisionKind(request: AssistantRequest): DeterministicDecisionKind {
  const intentKind = inferDecisionKindFromIntent(request.intent);
  if (intentKind) {
    return intentKind;
  }

  const conversationKind = inferDecisionKindFromConversation(request);
  if (conversationKind) {
    return conversationKind;
  }

  if (request.intent === "guide" || request.intent === "general") {
    return inferGuideIntentDecisionKind(request.question);
  }

  return inferDecisionKindFromQuestion(request.question);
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
    procedural_flow: () => buildProceduralDecision(officialElectionDataset),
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
