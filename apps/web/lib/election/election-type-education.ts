export type ElectionTypeSlug =
  | "lok-sabha"
  | "vidhan-sabha"
  | "rajya-sabha"
  | "municipal"
  | "panchayat"
  | "by-election";

export interface ElectionTypeCitation {
  label: string;
  url: string;
  note: string;
}

export interface ElectionTypeEducation {
  slug: ElectionTypeSlug;
  name: string;
  plainLanguageRole: string;
  whoConductsIt: string;
  voterRelevance: string;
  processSteps: string[];
  dataBoundary: string;
  assistantSafePrompt: string;
  citations: ElectionTypeCitation[];
}

const eciCitation: ElectionTypeCitation = {
  label: "Election Commission of India",
  url: "https://www.eci.gov.in/",
  note: "Official top-level source for ECI-conducted election notices and process information.",
};

const votersPortalCitation: ElectionTypeCitation = {
  label: "Voters' Services Portal",
  url: "https://voters.eci.gov.in/",
  note: "Official voter-service entry point for registration and roll-related actions.",
};

const affidavitCitation: ElectionTypeCitation = {
  label: "Candidate Affidavit Portal",
  url: "https://affidavit.eci.gov.in/",
  note: "Official source for declared candidate affidavits when candidate records are available.",
};

const odishaSecCitation: ElectionTypeCitation = {
  label: "State Election Commission, Odisha",
  url: "https://sec.odisha.gov.in/",
  note: "Official State Election Commission example describing Panchayati Raj Institution and Urban Local Body election administration.",
};

const panchayatGovCitation: ElectionTypeCitation = {
  label: "Ministry of Panchayati Raj",
  url: "https://panchayat.gov.in/",
  note: "Government of India source for Panchayati Raj institution context; election conduct still depends on the relevant State Election Commission.",
};

const mohuaCitation: ElectionTypeCitation = {
  label: "Ministry of Housing and Urban Affairs",
  url: "https://mohua.gov.in/",
  note: "Government of India source for urban local body context; municipal election conduct still depends on the relevant State Election Commission.",
};

export const electionTypeEducationRecords: ElectionTypeEducation[] = [
  {
    slug: "lok-sabha",
    name: "Lok Sabha election",
    plainLanguageRole:
      "Voters elect Members of Parliament for the lower house of Parliament from parliamentary constituencies.",
    whoConductsIt: "Election Commission of India.",
    voterRelevance:
      "This is a direct voter-facing election for parliamentary representation and government formation.",
    processSteps: [
      "Check voter registration and constituency details through official voter services.",
      "Track ECI schedule notifications, polling phases, counting, and result publication.",
      "Use official affidavit and result sources for candidate and outcome records.",
    ],
    dataBoundary:
      "The repository currently contains verified Lok Sabha 2024 sample dates and a Varanasi candidate sample. It does not claim live nationwide candidate or booth coverage.",
    assistantSafePrompt:
      "Explain the Lok Sabha election process and mark which facts are verified in this app versus general process education.",
    citations: [eciCitation, votersPortalCitation, affidavitCitation],
  },
  {
    slug: "vidhan-sabha",
    name: "Vidhan Sabha election",
    plainLanguageRole:
      "Voters elect Members of the Legislative Assembly for their state or union territory assembly constituency.",
    whoConductsIt: "Election Commission of India for state legislative assembly elections.",
    voterRelevance:
      "This is a direct voter-facing election for state or UT legislative representation and government formation.",
    processSteps: [
      "Identify your state or UT and assembly constituency before relying on dates.",
      "Use ECI notices and official state/UT election information for schedules.",
      "Use voter-service and affidavit sources for registration and candidate-record context.",
    ],
    dataBoundary:
      "The app includes selected official 2024 Assembly schedule samples for Andhra Pradesh, Arunachal Pradesh, Odisha, and Sikkim. It does not claim live schedules for every state or candidate list.",
    assistantSafePrompt:
      "Explain how Vidhan Sabha elections work and tell me what local facts you cannot verify from the loaded data.",
    citations: [eciCitation, votersPortalCitation, affidavitCitation],
  },
  {
    slug: "rajya-sabha",
    name: "Rajya Sabha election",
    plainLanguageRole:
      "Members of the Council of States are elected indirectly by elected MLAs; ordinary voters do not cast a direct Rajya Sabha ballot.",
    whoConductsIt:
      "Election Commission of India conducts the election process for Council of States vacancies.",
    voterRelevance:
      "Useful for civic understanding, but the ordinary voter action is indirect through assembly representation, not polling-day voting for Rajya Sabha seats.",
    processSteps: [
      "Understand that this is an indirect election, unlike Lok Sabha or Vidhan Sabha polling.",
      "Check ECI notices for vacancy schedules and official results.",
      "Do not expect polling-booth or ordinary voter checklist steps for this election type.",
    ],
    dataBoundary:
      "The app provides process education only. It does not claim live Rajya Sabha vacancy schedules, candidate nominations, or results.",
    assistantSafePrompt:
      "Explain Rajya Sabha elections and clearly say why ordinary voters do not vote directly in them.",
    citations: [eciCitation],
  },
  {
    slug: "municipal",
    name: "Municipal election",
    plainLanguageRole:
      "Voters elect urban local body representatives such as municipal corporation, municipality, or council representatives, depending on the state law.",
    whoConductsIt:
      "The relevant State Election Commission conducts municipal and urban local body elections.",
    voterRelevance:
      "This is often the most local urban election, affecting civic services and ward-level representation.",
    processSteps: [
      "Identify your state, city, and ward before using any municipal election date.",
      "Use the relevant State Election Commission for schedules, ward rolls, candidate lists, and results.",
      "Treat national ECI sources as general civic context, not as the municipal schedule authority.",
    ],
    dataBoundary:
      "The app provides general municipal election education and one official State Election Commission example. It does not claim live municipal schedules or polling-booth data for all states.",
    assistantSafePrompt:
      "Explain municipal elections and tell me which facts must come from my State Election Commission.",
    citations: [odishaSecCitation, mohuaCitation],
  },
  {
    slug: "panchayat",
    name: "Panchayat election",
    plainLanguageRole:
      "Voters elect rural local government representatives across Panchayati Raj Institution tiers, depending on state law.",
    whoConductsIt:
      "The relevant State Election Commission conducts Panchayati Raj Institution elections.",
    voterRelevance:
      "This is a direct rural local election for gram panchayat and related local bodies where applicable.",
    processSteps: [
      "Identify your state, district/block/gram panchayat context before trusting a schedule.",
      "Use the relevant State Election Commission for rolls, reservations, nominations, polling, and results.",
      "Use Panchayati Raj sources for institution context, not as a replacement for state election notices.",
    ],
    dataBoundary:
      "The app provides general panchayat election education and official context links. It does not claim live panchayat schedules, ward reservations, or candidate lists.",
    assistantSafePrompt:
      "Explain panchayat elections and identify what I must verify with my State Election Commission.",
    citations: [odishaSecCitation, panchayatGovCitation],
  },
  {
    slug: "by-election",
    name: "By-election",
    plainLanguageRole:
      "A by-election fills a vacancy that occurs between general elections, such as a vacant parliamentary, assembly, or local body seat.",
    whoConductsIt:
      "ECI conducts parliamentary and assembly by-elections; State Election Commissions conduct local body by-elections.",
    voterRelevance:
      "Only voters in the affected constituency or local body area participate, so jurisdiction is essential.",
    processSteps: [
      "Confirm the election authority first: ECI for Parliament/Assembly, State Election Commission for local bodies.",
      "Check official notices for the affected constituency and do not reuse dates from a different seat.",
      "Use official results and affidavits only for the specific by-election when available.",
    ],
    dataBoundary:
      "The app explains by-election logic but does not claim a live national feed of vacancies, schedules, or candidates.",
    assistantSafePrompt:
      "Explain by-elections and ask me for jurisdiction before giving any date-specific guidance.",
    citations: [eciCitation, odishaSecCitation],
  },
];

export function getElectionTypeEducation(slug: ElectionTypeSlug) {
  return electionTypeEducationRecords.find((record) => record.slug === slug);
}
