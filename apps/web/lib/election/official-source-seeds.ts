import type { OfficialResource } from "@/lib/election/types";

export const officialSourceSeeds = [
  {
    id: "voters-portal",
    title: "Voters' Services Portal",
    category: "voter_services",
    url: "https://voters.eci.gov.in/",
    description:
      "Official voter-services entry point for registration-related actions, awareness, and service navigation.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "electoral-search",
    title: "Electoral Search",
    category: "search",
    url: "https://electoralsearch.eci.gov.in/",
    description:
      "Official search interface for checking voter-roll presence and related electoral-search workflows.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "candidate-affidavit",
    title: "Candidate Affidavit Portal",
    category: "candidate",
    url: "https://affidavit.eci.gov.in/",
    description:
      "Official source for candidate affidavit lookup and declared candidate information.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "myth-vs-reality",
    title: "ECI Myth vs Reality",
    category: "myth",
    url: "https://www.eci.gov.in/mythvsreality/",
    description:
      "Official clarification page used to address common election-process myths and misinformation themes.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "eci-home",
    title: "Election Commission of India",
    category: "eci",
    url: "https://www.eci.gov.in/",
    description:
      "Official top-level source for election notices, process information, and commission updates.",
    sourceLabel: "Election Commission of India",
  },
] as const satisfies Omit<OfficialResource, "lastCheckedAt" | "freshness">[];
