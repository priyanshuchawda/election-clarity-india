export interface VoterJourneyStage {
  id: string;
  title: string;
  whatItMeans: string;
  voterAction: string;
  assistantPrompt: string;
  sourceResourceIds: string[];
  calendarPhaseCode?: "announcement" | "polling" | "counting" | "results";
}

export const voterJourneyStages: VoterJourneyStage[] = [
  {
    id: "understand-election-type",
    title: "Understand election type",
    whatItMeans:
      "First identify whether the question is about Lok Sabha, Vidhan Sabha, Rajya Sabha, municipal, panchayat, or a by-election, because the authority and process differ.",
    voterAction:
      "Start with the Election Commission source and ask the assistant to explain the relevant election type before acting on dates or candidate claims.",
    assistantPrompt:
      "Explain the difference between Lok Sabha, Vidhan Sabha, Rajya Sabha, municipal, panchayat, and by-elections for a first-time voter.",
    sourceResourceIds: ["eci-home"],
  },
  {
    id: "check-eligibility",
    title: "Check eligibility",
    whatItMeans:
      "A voter needs to understand the basic eligibility boundary before registration: age, Indian citizenship, and ordinary residence in the constituency.",
    voterAction:
      "Confirm eligibility and then use official voter services rather than unofficial agents or forwarded forms.",
    assistantPrompt:
      "Check my voter eligibility for India and tell me what official step I should take next.",
    sourceResourceIds: ["voters-portal", "electoral-search"],
  },
  {
    id: "register-or-update",
    title: "Register or update voter details",
    whatItMeans:
      "Registration, correction, transposition, deletion, and status checks are service workflows, not campaign workflows.",
    voterAction:
      "Use the Voters' Services Portal to register, update details, or check whether your name appears correctly before polling.",
    assistantPrompt:
      "Walk me through the official voter registration or correction steps without asking for private personal documents here.",
    sourceResourceIds: ["voters-portal", "electoral-search"],
  },
  {
    id: "track-election-timeline",
    title: "Track election timeline",
    whatItMeans:
      "Election schedules move from announcement to nominations, scrutiny, withdrawal, campaigning, polling, counting, and results.",
    voterAction:
      "Use verified ECI schedule records for the selected jurisdiction; if the app has no verified local date, treat the date as unknown and check official sources.",
    assistantPrompt:
      "Show the official election timeline for my state or constituency and mark anything that is missing or stale.",
    sourceResourceIds: ["eci-home"],
    calendarPhaseCode: "announcement",
  },
  {
    id: "learn-candidates-symbols-affidavits",
    title: "Learn candidates, symbols, and affidavits",
    whatItMeans:
      "Candidate education should use declared official records and affidavit portals, not rankings, persuasion, or popularity summaries.",
    voterAction:
      "Look up official candidate affidavits and symbols yourself; use the assistant only to explain what fields mean.",
    assistantPrompt:
      "Explain how to read a candidate affidavit and what each declared field means without recommending a candidate.",
    sourceResourceIds: ["candidate-affidavit", "eci-home"],
  },
  {
    id: "prepare-polling-day",
    title: "Prepare for polling day",
    whatItMeans:
      "Polling-day preparation is procedural: verify roll details, locate the official booth through official services, carry accepted ID, and follow polling-station instructions.",
    voterAction:
      "Confirm your polling details through official ECI tools first. Use Google Maps only for navigation after the official destination is known.",
    assistantPrompt:
      "Create a neutral polling-day checklist for me and warn me where official confirmation is required.",
    sourceResourceIds: ["voters-portal", "electoral-search"],
    calendarPhaseCode: "polling",
  },
  {
    id: "understand-counting-results",
    title: "Understand counting and results",
    whatItMeans:
      "Counting and result publication are official processes. The assistant should explain sequence and terminology, not predict outcomes.",
    voterAction:
      "Use official ECI result publications for final results and treat early social-media claims as unverified.",
    assistantPrompt:
      "Explain how counting and official result declaration work in India without predicting winners.",
    sourceResourceIds: ["eci-home"],
    calendarPhaseCode: "counting",
  },
  {
    id: "complaints-help",
    title: "Know complaint and help channels",
    whatItMeans:
      "Complaints and help requests should go to official election channels. The app should not collect sensitive complaint details itself.",
    voterAction:
      "Use official ECI or voter-service channels for help, and avoid sharing sensitive personal information with unofficial forms.",
    assistantPrompt:
      "Tell me which official election help path I should use for a registration, polling-day, or misinformation concern.",
    sourceResourceIds: ["voters-portal", "eci-home", "myth-vs-reality"],
  },
];
