import type { OfficialGuideSection } from "@/lib/election/types";

export const GUIDE_SECTION_SEEDS = [
  {
    title: "Check your voter status before polling day",
    summary:
      "Use official voter-service and search portals to confirm your details early instead of relying on forwarded messages or assumptions.",
    sourceResourceIds: ["voters-portal", "electoral-search"],
    items: [
      "Use the Electoral Search workflow to confirm whether your name appears in the roll.",
      "Use the Voters' Services Portal when you need official guidance on voter-related service flows.",
      "Treat unofficial booth or status claims as unverified until they match the official portals.",
    ],
  },
  {
    title: "Prepare for the polling-station visit",
    summary:
      "The product now points users to the real official service surfaces and explains the booth-day process in simple language.",
    sourceResourceIds: ["voters-portal", "eci-home"],
    items: [
      "Review your polling information through official ECI services before travelling.",
      "Carry accepted identification and follow the official booth process rather than relying on hearsay.",
      "If something seems wrong on polling day, ask staff and escalate through official channels instead of guessing.",
    ],
  },
  {
    title: "Check official explanations for process doubts",
    summary:
      "When questions drift toward myths or confusion about EVM/VVPAT, the guide should direct users to official clarifications first.",
    sourceResourceIds: ["myth-vs-reality"],
    items: [
      "Use the Myth vs Reality page before repeating a process claim.",
      "Separate election-process explanation from political persuasion or rumor.",
      "Use citations as the confidence layer, not confidence in the model alone.",
    ],
  },
  {
    title: "Use official complaint and help channels",
    summary:
      "Complaint, intimidation, and model-code concerns should move to official ECI complaint paths instead of informal escalation.",
    sourceResourceIds: ["cvigil", "voters-portal"],
    items: [
      "Use cVIGIL or the Voter Helpline path for election malpractice complaints.",
      "Keep complaint guidance procedural and evidence-focused; do not turn it into partisan advice.",
      "For local operational help, cross-check with the relevant CEO or State Election Commission surface.",
    ],
  },
  {
    title: "Respect state and local election boundaries",
    summary:
      "National ECI sources and State Election Commission sources cover different election responsibilities, especially for local bodies.",
    sourceResourceIds: ["ceo-delhi", "ceo-maharashtra", "maharashtra-sec", "eci-home"],
    items: [
      "Use CEO/state sources for state-specific voter-service context where available.",
      "Use State Election Commission sources for local body election context when a checked official record exists.",
      "When the app lacks a checked state/local record, say so and redirect users to the official state source.",
    ],
  },
] satisfies OfficialGuideSection[];
