import type { MockElectionDataset } from "@/lib/election/types";

export const mockElectionDataset: MockElectionDataset = {
  label: "Mock India General Election Dataset",
  disclaimer:
    "Practice-only data for building the product safely before real ECI and affidavit-backed integration.",
  lastUpdated: "2026-04-21",
  stages: [
    {
      slug: "roll-update",
      label: "Electoral roll update",
      timeframe: "January 2026",
      status: "completed",
      details:
        "The mock flow begins with voter-roll cleanup and awareness about registration or corrections.",
    },
    {
      slug: "notification",
      label: "Election notification",
      timeframe: "February 2026",
      status: "completed",
      details:
        "This stage frames when the election is formally announced and key public dates become visible.",
    },
    {
      slug: "nomination-and-scrutiny",
      label: "Nominations and scrutiny",
      timeframe: "March 2026",
      status: "current",
      details:
        "The mock app highlights this as the current stage so users can understand what candidate filing and scrutiny mean.",
    },
    {
      slug: "campaign-period",
      label: "Campaign period",
      timeframe: "April 2026",
      status: "upcoming",
      details:
        "This stage will later connect to educational content about what voters may hear and how to verify process facts safely.",
    },
    {
      slug: "polling",
      label: "Polling day",
      timeframe: "May 2026",
      status: "upcoming",
      details:
        "Polling-day guidance focuses on preparation, booth expectations, and common issues such as missing names or confusion about slips.",
    },
    {
      slug: "counting-and-results",
      label: "Counting and results",
      timeframe: "May 2026",
      status: "upcoming",
      details:
        "Final results and government formation explanation will be handled as a process walkthrough, not as political advice.",
    },
  ],
  guideSections: [
    {
      title: "Before polling day",
      summary:
        "Build confidence early by knowing your roll status, identifying documents, and understanding where official checks happen.",
      items: [
        "Verify whether your name appears on the electoral roll before polling day.",
        "Check your polling station details from the official voter-services flow instead of relying on forwarded messages.",
        "Keep one approved identity document ready and avoid waiting until the last minute.",
      ],
    },
    {
      title: "At the polling station",
      summary:
        "The booth experience should feel predictable. The guide breaks the visit into concrete steps for first-time voters.",
      items: [
        "Confirm your queue and booth details with election staff if you feel unsure.",
        "Follow the booth instructions in order and pay attention to the EVM and VVPAT explanation shown on-site.",
        "If you hit a problem, ask staff for the next official step instead of leaving with a guess.",
      ],
    },
    {
      title: "After casting the vote",
      summary:
        "The product explains what happens next so users understand counting and results without turning into a political opinion engine.",
      items: [
        "Your vote joins the secured polling process and later moves into counting under official procedures.",
        "Results are declared after counting, not immediately after individual polling.",
        "Government formation is explained as a civic process, not as endorsement content.",
      ],
    },
  ],
  pollingChecklist: [
    {
      title: "Check your details early",
      detail:
        "Use the official voter-service flow before polling day to avoid avoidable surprises at the booth.",
    },
    {
      title: "Carry approved identification",
      detail:
        "Bring an accepted identity document and keep your polling details handy if available.",
    },
    {
      title: "Ask official staff when stuck",
      detail:
        "If your name is missing or the booth feels confusing, escalate to staff or the official help path rather than guessing.",
    },
  ],
  candidates: [
    {
      id: "cand-1",
      name: "Asha Menon",
      party: "Civic Reform Party",
      constituency: "Bengaluru North",
      education: "MA, Public Policy",
      profession: "Public policy consultant",
      declaredCriminalCases: 0,
      declaredAssets: "INR 1.8 crore",
      affidavitUrl: "https://affidavit.eci.gov.in/",
    },
    {
      id: "cand-2",
      name: "Rohan Kulkarni",
      party: "People's Development Front",
      constituency: "Bengaluru North",
      education: "BTech, Mechanical Engineering",
      profession: "Business owner",
      declaredCriminalCases: 1,
      declaredAssets: "INR 3.2 crore",
      affidavitUrl: "https://affidavit.eci.gov.in/",
    },
    {
      id: "cand-3",
      name: "Farah Siddiqui",
      party: "National Unity Forum",
      constituency: "Bengaluru North",
      education: "LLB",
      profession: "Advocate",
      declaredCriminalCases: 0,
      declaredAssets: "INR 92 lakh",
      affidavitUrl: "https://affidavit.eci.gov.in/",
    },
  ],
};

