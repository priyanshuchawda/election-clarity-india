import { routingTieBreakOrder } from "./lexicon";
import type { DeterministicDecisionKind, RoutingSignal } from "./types";

export function rankRoutingSignals(signals: RoutingSignal[]) {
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

export function chooseRoutingKind(signals: RoutingSignal[]) {
  return rankRoutingSignals(signals).kind;
}
