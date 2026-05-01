import type { OfficialTimelineStage } from "@/lib/election/types";

export const LIFECYCLE_STAGE_SEEDS = [
  {
    slug: "roll-check",
    label: "Electoral roll and voter-service checks",
    details:
      "Before any polling-day action, voters should verify roll presence and service details through official voter-service surfaces.",
    sourceResourceIds: ["voters-portal", "electoral-search"],
  },
  {
    slug: "notification-and-process",
    label: "Election notices and process awareness",
    details:
      "The commission site is the official top-level source for notices, process updates, and election information.",
    sourceResourceIds: ["eci-home"],
  },
  {
    slug: "candidate-records",
    label: "Candidate filing visibility",
    details:
      "Candidate affidavit records should be checked through the official affidavit portal instead of summaries without source links.",
    sourceResourceIds: ["candidate-affidavit"],
  },
  {
    slug: "polling-day",
    label: "Polling-day execution",
    details:
      "Booth-day guidance should stay procedural and direct users back to official information paths when confusion arises.",
    sourceResourceIds: ["voters-portal", "eci-home"],
  },
  {
    slug: "myth-check",
    label: "Myth clarification and process trust checks",
    details:
      "Questions about EVM/VVPAT and election mechanics should be checked against official myth-clarification references.",
    sourceResourceIds: ["myth-vs-reality"],
  },
  {
    slug: "complaint-help",
    label: "Complaint and voter-help channels",
    details:
      "Reports of malpractice, intimidation, and model-code issues should route to official complaint/help surfaces.",
    sourceResourceIds: ["cvigil", "voters-portal"],
  },
  {
    slug: "results-and-state-boundaries",
    label: "Results and state/local boundaries",
    details:
      "Result publication, state CEO pages, and State Election Commission pages are official surfaces with different jurisdictional scopes.",
    sourceResourceIds: ["eci-results", "ceo-delhi", "ceo-maharashtra", "maharashtra-sec"],
  },
] satisfies OfficialTimelineStage[];
