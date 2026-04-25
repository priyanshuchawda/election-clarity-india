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

function inferDecisionKind(request: AssistantRequest): DeterministicDecisionKind {
  if (request.intent === "timeline") {
    return "timeline";
  }

  if (request.intent === "candidate_record") {
    return "candidate_record";
  }

  if (request.intent === "myth_check") {
    return "myth_check";
  }

  if (request.intent === "scenario") {
    return "procedural_flow";
  }

  if (request.intent === "guide" || request.intent === "general") {
    if (eligibilityPattern.test(request.question)) {
      return "eligibility_steps";
    }

    if (proceduralPattern.test(request.question)) {
      return "procedural_flow";
    }

    return "guide";
  }

  if (candidatePattern.test(request.question)) {
    return "candidate_record";
  }

  if (timelinePattern.test(request.question)) {
    return "timeline";
  }

  if (mythPattern.test(request.question)) {
    return "myth_check";
  }

  if (eligibilityPattern.test(request.question)) {
    return "eligibility_steps";
  }

  if (proceduralPattern.test(request.question)) {
    return "procedural_flow";
  }

  return "guide";
}

export function buildDeterministicAssistantDecision(
  request: AssistantRequest,
  officialElectionDataset: OfficialElectionDataset = getOfficialElectionDataset(),
): DeterministicAssistantDecision {
  const kind = inferDecisionKind(request);

  if (kind === "timeline") {
    return buildTimelineDecision(officialElectionDataset);
  }

  if (kind === "candidate_record") {
    return buildCandidateDecision(officialElectionDataset);
  }

  if (kind === "myth_check") {
    return buildMythDecision();
  }

  if (kind === "eligibility_steps") {
    return buildEligibilityDecision(officialElectionDataset);
  }

  if (kind === "procedural_flow") {
    return buildProceduralDecision(officialElectionDataset);
  }

  return buildGuideDecision(officialElectionDataset);
}

export function getAssistantMode(question: string): AssistantMode {
  const decision = buildDeterministicAssistantDecision({
    contractVersion: "1",
    question,
  });

  return decision.mode;
}
