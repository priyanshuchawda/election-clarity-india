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
    id: "ceo-maharashtra",
    title: "Chief Electoral Officer, Maharashtra",
    category: "state_ceo",
    url: "https://ceoelection.maharashtra.gov.in/",
    description:
      "Official state Chief Electoral Officer source for Maharashtra voter information, electoral-roll services, notices, and state-specific election-service context.",
    sourceLabel: "Chief Electoral Officer, Maharashtra",
  },
  {
    id: "ceo-karnataka",
    title: "Chief Electoral Officer, Karnataka",
    category: "state_ceo",
    url: "https://ceo.karnataka.gov.in/",
    description:
      "Official state Chief Electoral Officer source for Karnataka voter information, electoral-roll services, notices, and state-specific election-service context.",
    sourceLabel: "Chief Electoral Officer, Karnataka",
  },
  {
    id: "ceo-tamil-nadu",
    title: "Chief Electoral Officer, Tamil Nadu",
    category: "state_ceo",
    url: "https://elections.tn.gov.in/",
    description:
      "Official state Chief Electoral Officer source for Tamil Nadu voter information, electoral-roll services, notices, and state-specific election-service context.",
    sourceLabel: "Chief Electoral Officer, Tamil Nadu",
  },
  {
    id: "ceo-uttar-pradesh",
    title: "Chief Electoral Officer, Uttar Pradesh",
    category: "state_ceo",
    url: "https://ceouttarpradesh.nic.in/",
    description:
      "Official state Chief Electoral Officer source for Uttar Pradesh voter information, electoral-roll services, notices, and state-specific election-service context.",
    sourceLabel: "Chief Electoral Officer, Uttar Pradesh",
  },
  {
    id: "ceo-west-bengal",
    title: "Chief Electoral Officer, West Bengal",
    category: "state_ceo",
    url: "https://ceowestbengal.wb.gov.in/",
    description:
      "Official state Chief Electoral Officer source for West Bengal voter information, electoral-roll services, notices, and state-specific election-service context.",
    sourceLabel: "Chief Electoral Officer, West Bengal",
  },
  {
    id: "ceo-kerala",
    title: "Chief Electoral Officer, Kerala",
    category: "state_ceo",
    url: "https://www.ceo.kerala.gov.in/",
    description:
      "Official state Chief Electoral Officer source for Kerala voter information, electoral-roll services, notices, and state-specific election-service context.",
    sourceLabel: "Chief Electoral Officer, Kerala",
  },
  {
    id: "ceo-gujarat",
    title: "Chief Electoral Officer, Gujarat",
    category: "state_ceo",
    url: "https://ceo.gujarat.gov.in/",
    description:
      "Official state Chief Electoral Officer source for Gujarat voter information, electoral-roll services, notices, and state-specific election-service context.",
    sourceLabel: "Chief Electoral Officer, Gujarat",
  },
  {
    id: "ceo-rajasthan",
    title: "Chief Electoral Officer, Rajasthan",
    category: "state_ceo",
    url: "https://election.rajasthan.gov.in/",
    description:
      "Official state Chief Electoral Officer source for Rajasthan voter information, electoral-roll services, notices, and state-specific election-service context.",
    sourceLabel: "Chief Electoral Officer, Rajasthan",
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
