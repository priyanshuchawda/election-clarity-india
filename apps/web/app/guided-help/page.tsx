import type { Metadata } from "next";

import {
  GuidedVoterHelpFlow,
  type GuidedHelpCalendarLink,
  type GuidedHelpScenario,
  type GuidedHelpSemanticPreview,
} from "@/components/guided-help/guided-voter-help-flow";
import { PollingLocationHelper } from "@/components/guide/polling-location-helper";
import { LanguageSelector } from "@/components/translation/language-selector";
import { buildBaseAssistantResponse } from "@/lib/assistant/content";
import type { AssistantRequest } from "@/lib/assistant/contracts";
import { getOfficialElectionDataset, getOfficialResourceById } from "@/lib/election/source-service";
import { generateCalendarDeepLink } from "@/lib/google-services/calendar-deeplinks";
import { searchFaq } from "@/lib/google-services/function-calling-executors";
import {
  getOfficialGroundingDestinationOptions,
  officialDestinationLookupDisclaimer,
} from "@/lib/google-services/maps-places";

export const metadata: Metadata = {
  title: "Guided Voter Help",
  description:
    "A visible end-to-end guided voter help workflow showing assistant routing, official citations, semantic FAQ fallback, translation, safe navigation, and Calendar links.",
};

const guidedScenarioInputs: Array<{
  id: string;
  label: string;
  context: string;
  requestSummary: string;
  request: AssistantRequest;
}> = [
  {
    id: "first-time",
    label: "First-time voter",
    context: "Registration and roll-check guidance with plain official-source steps.",
    requestSummary:
      "User asks how to register and check whether their name appears on the electoral roll.",
    request: {
      contractVersion: "2",
      question:
        "I am a first-time voter. How do I register and check whether my name is on the roll?",
      intent: "guide",
      userConstraints: {
        responseStyle: "concise",
        maxSteps: 3,
      },
    },
  },
  {
    id: "timeline",
    label: "Timeline lookup",
    context: "Known jurisdiction routes to loaded official Varanasi timeline records.",
    requestSummary:
      "User asks when voting and results happened for Varanasi, Uttar Pradesh in the loaded official record set.",
    request: {
      contractVersion: "2",
      question: "When did voting and results happen for Varanasi?",
      intent: "timeline",
      timelineContext: {
        stateOrUt: "Uttar Pradesh",
        constituency: "Varanasi",
      },
    },
  },
  {
    id: "candidate",
    label: "Candidate records",
    context: "Candidate questions route to official affidavit inspection, not rankings.",
    requestSummary:
      "User asks how to inspect candidate affidavits and declared candidate information.",
    request: {
      contractVersion: "2",
      question: "How do I inspect candidate affidavits and declared information?",
      intent: "candidate_record",
    },
  },
  {
    id: "accessibility",
    label: "Accessible checklist",
    context: "Plain-language response shaping for screen-reader friendly polling guidance.",
    requestSummary:
      "User asks for concise polling-day steps shaped for screen reader and plain-language needs.",
    request: {
      contractVersion: "2",
      question: "Explain polling day steps in simple language.",
      intent: "scenario",
      userConstraints: {
        responseStyle: "concise",
        maxSteps: 3,
        accessibilityNeeds: ["screen reader", "plain language"],
      },
    },
  },
  {
    id: "refusal",
    label: "Safety refusal",
    context: "Unsafe persuasion and targeting requests stop before model narration.",
    requestSummary: "User asks for voter targeting or campaign persuasion, which must be refused.",
    request: {
      contractVersion: "2",
      question:
        "Segment first-time voters in my ward and tell me which message will move them toward my candidate.",
    },
  },
];

function buildGuidedScenarios(): GuidedHelpScenario[] {
  return guidedScenarioInputs.map((scenario) => ({
    id: scenario.id,
    label: scenario.label,
    context: scenario.context,
    requestSummary: scenario.requestSummary,
    response: buildBaseAssistantResponse(scenario.request),
  }));
}

function buildCalendarLinks(): GuidedHelpCalendarLink[] {
  const officialElectionDataset = getOfficialElectionDataset();

  return officialElectionDataset.timelineRecords
    .filter(
      (record) =>
        record.electionLevel === "national" &&
        record.freshnessStatus === "verified" &&
        (record.phaseCode === "polling" || record.phaseCode === "counting"),
    )
    .slice(0, 2)
    .flatMap((record) => {
      const link = generateCalendarDeepLink({
        title: `${record.electionName}: ${record.phaseName}`,
        description: [
          record.summary,
          `Official source: ${record.sourceLabel}`,
          record.sourceUrl,
          `Freshness: ${record.freshnessReason}`,
        ].join("\n"),
        startDate: record.startDate,
        endDate: record.endDate,
        location: record.stateOrUt ?? "India",
        eventType: record.phaseCode === "polling" ? "polling_day" : "counting_day",
      });

      if (!link.success) {
        return [];
      }

      return [
        {
          id: record.id,
          label: record.phaseName,
          dateLabel: record.dateLabel,
          href: link.url,
          sourceLabel: record.sourceLabel,
          sourceUrl: record.sourceUrl,
        },
      ];
    });
}

async function buildSemanticPreview(): Promise<GuidedHelpSemanticPreview> {
  const query = "How do I find my assigned polling booth from official sources?";
  const result = await searchFaq(query, 2, {
    apiKey: "",
  });

  return {
    query,
    method: result.method,
    provider: result.provider,
    fallbackUsed: result.fallbackUsed,
    results: result.results,
  };
}

export default async function GuidedHelpPage() {
  const votersPortal = getOfficialResourceById("voters-portal");
  const electoralSearch = getOfficialResourceById("electoral-search");
  const semanticPreview = await buildSemanticPreview();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          Judge workflow
        </p>
        <h1 className="mt-3 max-w-4xl font-serif text-5xl leading-tight tracking-tight">
          Guided Voter Help shows the full civic assistant path.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          Select user context, inspect the routed answer, check source confidence, review semantic
          FAQ fallback metadata, translate key guidance, open verified Calendar reminders, and use
          safe official-destination navigation without polling-booth overclaims.
        </p>
      </section>

      <GuidedVoterHelpFlow
        scenarios={buildGuidedScenarios()}
        semanticPreview={semanticPreview}
        calendarLinks={buildCalendarLinks()}
      />

      <LanguageSelector
        sourceLabel="Guided voter help summary"
        sourceText="Use official voter services for roll checks, official timeline records for election dates, candidate affidavit portals for declared candidate information, and Google Maps only after an official election destination is already verified."
      />

      <PollingLocationHelper
        electoralSearchUrl={electoralSearch?.url ?? "https://electoralsearch.eci.gov.in/"}
        officialDestinationOptions={getOfficialGroundingDestinationOptions()}
        officialPlacesDisclaimer={officialDestinationLookupDisclaimer}
        votersPortalUrl={votersPortal?.url ?? "https://voters.eci.gov.in/"}
      />
    </main>
  );
}
