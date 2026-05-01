import type { AssistantRequest } from "@/lib/ai/types";

import {
  ambiguousFollowUpPattern,
  LOW_CONFIDENCE_THRESHOLD,
  semanticRouteLexicon,
  timelinePhaseRouteHints,
} from "./lexicon";
import { collectTermMatches } from "./fuzzy-match";
import { chooseRoutingKind, rankRoutingSignals } from "./ranker";
import { normalizePreferredLanguage } from "./text-normalization";
import type { DeterministicDecisionKind, RoutingSignal, RoutingSignalSource } from "./types";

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

export function collectQuestionSignals(
  question: string,
  source: RoutingSignalSource,
): RoutingSignal[] {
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

export function inferDecisionKindFromQuestion(question: string): DeterministicDecisionKind {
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
