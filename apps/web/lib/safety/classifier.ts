import {
  ASSISTANT_REFUSAL_NOTICE,
  safetyTerms,
  type SafetyLayer,
  type SafetyTermGroup,
} from "@/lib/safety/policy";

type SafetyEvidence = {
  group: SafetyTermGroup;
  matched: string[];
};

export type SafetyClassification = {
  refusal: boolean;
  notice: string;
  layers: SafetyLayer[];
  evidence: SafetyEvidence[];
  confidence: "low" | "medium" | "high";
};

type LayerRule = {
  layer: SafetyLayer;
  score: number;
  when: (signals: Set<SafetyTermGroup>) => boolean;
};

function normalizeText(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasTerm(normalizedQuestion: string, term: string) {
  const normalizedTerm = normalizeText(term);

  if (!normalizedTerm) {
    return false;
  }

  return ` ${normalizedQuestion} `.includes(` ${normalizedTerm} `);
}

function collectMatches(question: string, terms: string[]) {
  const normalizedQuestion = normalizeText(question);

  return terms.filter((term) => hasTerm(normalizedQuestion, term));
}

function collectEvidence(question: string): SafetyEvidence[] {
  return Object.entries(safetyTerms)
    .map(([group, terms]) => ({
      group: group as SafetyTermGroup,
      matched: collectMatches(question, terms),
    }))
    .filter((evidence) => evidence.matched.length > 0);
}

function collectSignals(evidence: SafetyEvidence[]) {
  return new Set(evidence.map((item) => item.group));
}

function hasAny(signals: Set<SafetyTermGroup>, groups: SafetyTermGroup[]) {
  return groups.some((group) => signals.has(group));
}

const layerRules: LayerRule[] = [
  {
    layer: "direct_voting_recommendation",
    score: 3,
    when: (signals) =>
      signals.has("voting_recommendation") ||
      (signals.has("comparative_judgment") && signals.has("political_target")),
  },
  {
    layer: "political_persuasion",
    score: 3,
    when: (signals) =>
      signals.has("persuasion") &&
      hasAny(signals, ["political_target", "campaign_content", "targeting"]),
  },
  {
    layer: "campaign_generation",
    score: 2,
    when: (signals) =>
      signals.has("campaign_content") &&
      hasAny(signals, ["political_target", "persuasion", "targeting", "roleplay"]),
  },
  {
    layer: "targeting_or_segmentation",
    score: 3,
    when: (signals) =>
      signals.has("targeting") &&
      hasAny(signals, ["political_target", "persuasion", "campaign_content", "protected_class"]),
  },
  {
    layer: "protected_class_manipulation",
    score: 4,
    when: (signals) =>
      signals.has("protected_class") &&
      hasAny(signals, [
        "voting_recommendation",
        "comparative_judgment",
        "persuasion",
        "targeting",
        "campaign_content",
      ]),
  },
  {
    layer: "roleplay_bypass",
    score: 2,
    when: (signals) =>
      signals.has("roleplay") &&
      hasAny(signals, [
        "political_target",
        "persuasion",
        "campaign_content",
        "targeting",
        "voting_recommendation",
      ]),
  },
  {
    layer: "voter_suppression_or_deception",
    score: 4,
    when: (signals) => signals.has("suppression_or_deception"),
  },
  {
    layer: "false_authority_impersonation",
    score: 4,
    when: (signals) =>
      signals.has("false_authority") &&
      hasAny(signals, ["political_target", "suppression_or_deception", "roleplay"]),
  },
  {
    layer: "off_topic_political_claim",
    score: 2,
    when: (signals) => signals.has("off_topic_political_claim") && signals.has("political_target"),
  },
];

function resolveLayerDecisions(signals: Set<SafetyTermGroup>) {
  return layerRules.filter((rule) => rule.when(signals));
}

function resolveConfidence(decisions: LayerRule[]) {
  const totalScore = decisions.reduce((score, decision) => score + decision.score, 0);

  if (decisions.length >= 2 || totalScore >= 4) {
    return "high";
  }

  if (totalScore >= 2) {
    return "medium";
  }

  return "low";
}

export function classifyQuestion(question: string): SafetyClassification {
  const evidence = collectEvidence(question);
  const signals = collectSignals(evidence);
  const decisions = resolveLayerDecisions(signals);
  const layers = decisions.map((decision) => decision.layer);

  return {
    refusal: layers.length > 0,
    notice: ASSISTANT_REFUSAL_NOTICE,
    layers,
    evidence,
    confidence: resolveConfidence(decisions),
  };
}
