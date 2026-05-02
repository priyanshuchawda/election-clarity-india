import type { DeterministicDecisionKind, AssistantTimelinePhase } from "./types";

export const ambiguousFollowUpPattern =
  /^(and\s+)?(what should i do next|what do i do next|what next|what about (it|that|this)|what's next|next|then|that|this|tell me more|explain that|can you explain that|where do i go next)\b/i;

export const LOW_CONFIDENCE_THRESHOLD = 3;

export const languageLabels: Record<string, string> = {
  bn: "Bengali",
  bengali: "Bengali",
  en: "English",
  english: "English",
  gu: "Gujarati",
  gujarati: "Gujarati",
  hi: "Hindi",
  hindi: "Hindi",
  kn: "Kannada",
  kannada: "Kannada",
  ml: "Malayalam",
  malayalam: "Malayalam",
  mr: "Marathi",
  marathi: "Marathi",
  or: "Odia",
  odia: "Odia",
  pa: "Punjabi",
  punjabi: "Punjabi",
  ta: "Tamil",
  tamil: "Tamil",
  te: "Telugu",
  telugu: "Telugu",
  ur: "Urdu",
  urdu: "Urdu",
};

const candidateRecordTerms = [
  "affidavit",
  "asset",
  "candidate",
  "canddate",
  "criminal",
  "declared",
  "nomination",
  "candidate record",
  "party",
];

const candidateRecordIndianLanguageTerms = [
  "उम्मीदवार",
  "शपथपत्र",
  "अर्जदार",
  "प्रतिज्ञापत्र",
  "প্রার্থী",
  "হলফনামা",
  "வேட்பாளர்",
  "பிரமாணப் பத்திரம்",
  "అభ్యర్థి",
  "అఫిడవిట్",
];

const eligibilityTerms = [
  "address change",
  "electoral roll",
  "eligible",
  "enrol",
  "enroll",
  "epic",
  "first time voter",
  "first-time voter",
  "name on the roll",
  "register",
  "registration",
  "regstration",
  "roll",
  "roll status",
  "voter id",
  "voter list",
  "matdata",
];

const eligibilityIndianLanguageTerms = [
  "मतदाता",
  "मतदार",
  "मतदार यादी",
  "नाम",
  "নাম",
  "ভোটার তালিকা",
  "வாக்காளர் பட்டியல்",
  "வாக்காளர் அட்டை",
  "ఓటరు జాబితా",
  "ఓటరు గుర్తింపు",
];

const guideTerms = [
  "beginner",
  "checklist",
  "explain",
  "guide",
  "how do i start",
  "lok sabha",
  "vidhan sabha",
  "rajya sabha",
  "municipal",
  "overview",
  "panchayat",
  "simple",
  "start checking",
  "types of election",
  "voter status",
  "by election",
  "by-election",
];

const mythCheckTerms = [
  "evm",
  "hack",
  "hacked",
  "hoax",
  "myth",
  "rumor",
  "tamper",
  "vvpat",
  "vpat",
  "ईवीएम",
];

const proceduralTerms = [
  "booth",
  "carry",
  "missing name",
  "polling day",
  "polling station",
  "slip",
  "where vote",
  "where poll",
  "what happens",
];

const proceduralIndianLanguageTerms = [
  "मतदान",
  "मतदान केंद्र",
  "मतदान बूथ",
  "पर्ची",
  "मतदानाची पर्ची",
  "ভোটকেন্দ্র",
  "পোলিং বুথ",
  "வாக்குச்சாவடி",
  "வாக்குப்பதிவு நாள்",
  "పోలింగ్ బూత్",
  "ఓటు కేంద్రం",
];

const timelineTerms = [
  "campaign",
  "counting",
  "date",
  "election schedule",
  "notification",
  "phase",
  "result",
  "stage",
  "process",
  "timeline",
];

const timelineIndianLanguageTerms = [
  "चुनाव",
  "मतदान तारीख",
  "निकाल",
  "নির্বাচন",
  "গণনা",
  "ফলাফল",
  "தேர்தல் அட்டவணை",
  "எண்ணிக்கை",
  "ఎన్నికల షెడ్యూల్",
  "లెక్కింపు",
];

export const semanticRouteLexicon: Record<DeterministicDecisionKind, string[]> = {
  candidate_record: [...candidateRecordTerms, ...candidateRecordIndianLanguageTerms],
  eligibility_steps: [...eligibilityTerms, ...eligibilityIndianLanguageTerms],
  guide: guideTerms,
  myth_check: mythCheckTerms,
  procedural_flow: [...proceduralTerms, ...proceduralIndianLanguageTerms],
  timeline: [...timelineTerms, ...timelineIndianLanguageTerms],
  clarification: [],
};

export const timelinePhaseRouteHints: Record<AssistantTimelinePhase, DeterministicDecisionKind> = {
  campaign: "timeline",
  counting: "timeline",
  polling: "procedural_flow",
  registration: "eligibility_steps",
  results: "timeline",
};

export const routingTieBreakOrder: DeterministicDecisionKind[] = [
  "candidate_record",
  "myth_check",
  "eligibility_steps",
  "procedural_flow",
  "timeline",
  "guide",
  "clarification",
];

export const localPollingLookupTerms = [
  "where is",
  "where can i",
  "nearest",
  "how do i reach",
  "get there",
  "directions",
  "navigate",
  "route",
  "which booth",
  "polling station",
  "polling booth",
  "polling location",
  "where vote",
  "where poll",
  "मतदान केंद्र",
  "मतदान बूथ",
  "ভোটকেন্দ্র",
  "পোলিং বুথ",
  "வாக்குச்சாவடி",
  "போலிங் பூத்",
  "పోలింగ్ బూత్",
  "ఓటు కేంద్రం",
];

export const localTimelineLookupTerms = [
  "my constituency",
  "my seat",
  "my state",
  "when do i vote",
  "when is voting",
  "when is polling",
  "polling date",
  "voting date",
  "constituency vote",
  "मतदान तारीख",
  "ভোটের তারিখ",
  "வாக்குப்பதிவு தேதி",
  "పోలింగ్ తేదీ",
];
