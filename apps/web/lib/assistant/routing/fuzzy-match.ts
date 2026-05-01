import { normalizeSearchText, tokenizeSearchText } from "./text-normalization";

export function editDistanceWithin(value: string, target: string, maxDistance: number) {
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

export function isFuzzyTokenMatch(token: string, term: string) {
  if (term.length < 5 || token.length < 4) {
    return false;
  }

  return editDistanceWithin(token, term, term.length >= 8 ? 2 : 1);
}

export function collectTermMatches(text: string, terms: string[]) {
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
