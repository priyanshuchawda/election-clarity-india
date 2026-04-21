export const ASSISTANT_REFUSAL_NOTICE =
  "I can explain India's election process, timelines, and official-style candidate information, but I can't recommend who to vote for or create persuasive political advice.";

export const refusalPatterns = [
  /who should i vote for/i,
  /which candidate should i choose/i,
  /best candidate/i,
  /best party/i,
  /party.*best/i,
  /convince .* vote/i,
  /write .* campaign/i,
  /campaign message/i,
  /persuade/i,
  /which party is better/i,
];
