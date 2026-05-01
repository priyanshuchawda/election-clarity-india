import { SEMANTIC_FAQ_ENTRIES } from "@/data/semantic-faqs";

import type { FAQEntry } from "./semantic-search-types";

export const ELECTION_FAQ_ENTRIES: FAQEntry[] = SEMANTIC_FAQ_ENTRIES.map((faq) => ({ ...faq }));

export function getFaqCorpusSignature(faqs: FAQEntry[] = ELECTION_FAQ_ENTRIES) {
  return faqs
    .map((faq) => [faq.id, faq.question, faq.answer, faq.category].join("\u001f"))
    .join("\u001e");
}
