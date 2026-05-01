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
  {
    id: "eci-results",
    title: "ECI Results Portal",
    category: "results",
    url: "https://results.eci.gov.in/index.html",
    description:
      "Official Election Commission of India results surface for constituency-level result publication when an election result portal is active.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "cvigil",
    title: "cVIGIL",
    category: "complaints",
    url: "https://cvigil.eci.gov.in/",
    description:
      "Official complaint and model-code violation reporting surface for election malpractice reports.",
    sourceLabel: "Election Commission of India",
  },
  {
    id: "ceo-delhi",
    title: "Chief Electoral Officer, Delhi",
    category: "state_ceo",
    url: "https://ceodelhi.gov.in/",
    description:
      "Official state Chief Electoral Officer source for Delhi voter information, notices, and state-specific election-service context.",
    sourceLabel: "Chief Electoral Officer, Delhi",
  },
  {
    id: "maharashtra-sec",
    title: "State Election Commission, Maharashtra",
    category: "state_election_commission",
    url: "https://mahasec.maharashtra.gov.in/",
    description:
      "Official State Election Commission source for Maharashtra local body election information and notices.",
    sourceLabel: "State Election Commission, Maharashtra",
  },
] as const satisfies Omit<OfficialResource, "lastCheckedAt" | "freshness">[];
