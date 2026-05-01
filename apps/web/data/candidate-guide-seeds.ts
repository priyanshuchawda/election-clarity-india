import type { CandidateSourceGuide } from "@/lib/election/types";

export const CANDIDATE_GUIDE_SEEDS = [
  {
    title: "Candidate affidavit lookup",
    description:
      "Use the official affidavit portal when you want candidate-level declared information instead of ranked or opinionated summaries.",
    sourceResourceId: "candidate-affidavit",
    availableFields: [
      "declared criminal cases",
      "declared assets and liabilities",
      "education",
      "profession",
    ],
  },
  {
    title: "Election Commission context",
    description:
      "Use the main commission site and voter-service portals for surrounding process context before and after candidate lookup.",
    sourceResourceId: "eci-home",
    availableFields: ["official notices", "process information", "service links"],
  },
  {
    title: "Result publication context",
    description:
      "Use the official ECI results portal for result publication context when it is reachable; otherwise mark result freshness as unavailable instead of inventing outcomes.",
    sourceResourceId: "eci-results",
    availableFields: ["constituency result publication", "counting status", "result links"],
  },
] satisfies CandidateSourceGuide[];
