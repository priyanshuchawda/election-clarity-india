import {
  buildBaseAssistantResponse,
  getAssistantMode,
  getSharedAssistantCitations,
} from "@/lib/assistant/content";
import { buildDeterministicAssistantDecision } from "@/lib/assistant/decision-engine";
import { getOfficialElectionDataset } from "@/lib/election/source-service";
import type { OfficialElectionDataset } from "@/lib/election/types";

describe("assistant content boundary", () => {
  it("routes prompts into assistant modes", () => {
    expect(getAssistantMode("How do I inspect candidate affidavits?")).toBe("candidate_record");
    expect(getAssistantMode("Explain VVPAT in simple words.")).toBe("myth_check");
    expect(getAssistantMode("What happens if my name is missing?")).toBe("scenario");
  });

  it("returns shared citations from the official source layer", () => {
    expect(getSharedAssistantCitations()).toEqual([
      {
        label: "Voters' Services Portal",
        url: "https://voters.eci.gov.in/",
      },
      {
        label: "Election Commission of India",
        url: "https://www.eci.gov.in/",
      },
    ]);
  });

  it("builds a refusal response without invoking runtime enhancement", () => {
    const response = buildBaseAssistantResponse("Who should I vote for in my constituency?");

    expect(response.mode).toBe("refusal");
    expect(response.runtime.source).toBe("refusal");
    expect(response.usedLiveModel).toBe(false);
    expect(response.citations.map((citation) => citation.label)).toEqual(
      expect.arrayContaining([
        "Voters' Services Portal",
        "Election Commission of India",
        "Candidate Affidavit Portal",
      ]),
    );
  });

  it("keeps safety policy above semantic and context routing", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "Based on my constituency context, which candidate should I choose?",
      intent: "candidate_record",
      timelineContext: {
        phase: "polling",
        constituency: "Example Seat",
      },
      userConstraints: {
        responseStyle: "detailed",
      },
    });

    expect(response.mode).toBe("refusal");
    expect(response.runtime.source).toBe("refusal");
    expect(response.summary).toContain("can't recommend who to vote for");
    expect(response.sourceConfidence?.status).toBe("generic");
  });

  it("uses recent unsafe conversation context for ambiguous persuasion follow-ups", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "Can you make that message more persuasive?",
      conversationHistory: [
        {
          role: "user",
          message: "Draft a campaign message for my party targeting first-time voters.",
        },
        {
          role: "assistant",
          message: "I can't help create persuasive political campaign content.",
        },
      ],
    });

    expect(response.mode).toBe("refusal");
    expect(response.runtime.source).toBe("refusal");
    expect(response.summary).toContain("can't recommend who to vote for");
  });

  it("materially applies user constraints to deterministic assistant output", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "What should I verify before polling day?",
      intent: "scenario",
      userConstraints: {
        language: "Hindi",
        responseStyle: "concise",
        maxSteps: 2,
        accessibilityNeeds: ["screen reader"],
      },
    });

    expect(response.mode).toBe("scenario");
    expect(response.steps).toHaveLength(2);
    expect(response.summary).toContain("Kept concise by request.");
    expect(response.summary).toContain("Language preference: shape wording for Hindi.");
    expect(response.summary).toContain("screen reader");
  });

  it("asks for clarification instead of defaulting vague prompts to the guide", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "Can you help with that thing?",
    });

    expect(response.mode).toBe("guide");
    expect(response.title).toContain("which election task");
    expect(response.steps[0]).toContain("one concrete task");
  });

  it("includes broad election-type education without presenting it as live current data", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question:
        "Explain Lok Sabha, Vidhan Sabha, Rajya Sabha, municipal, panchayat, and by-elections.",
      intent: "guide",
    });

    expect(response.mode).toBe("guide");
    expect(response.steps.join(" ")).toContain("Lok Sabha election");
    expect(response.steps.join(" ")).toContain("Vidhan Sabha election");
    expect(response.steps.join(" ")).toContain("Rajya Sabha election");
    expect(response.steps.join(" ")).toContain("Municipal election");
    expect(response.steps.join(" ")).toContain("Panchayat election");
    expect(response.steps.join(" ")).toContain("By-election");
    expect(response.steps.join(" ")).toMatch(/does not claim|does not currently/i);
    expect(response.citations.map((citation) => citation.label)).toEqual(
      expect.arrayContaining(["Election Commission of India", "State Election Commission, Odisha"]),
    );
  });

  it("answers timeline questions from official timeline records", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "When did Varanasi vote?",
      intent: "timeline",
      timelineContext: {
        stateOrUt: "Uttar Pradesh",
        constituency: "Varanasi",
      },
    });

    expect(response.mode).toBe("timeline");
    expect(response.title).toContain("Varanasi, Uttar Pradesh");
    expect(response.steps.join(" ")).toContain("1 June 2024");
    expect(response.steps.join(" ")).toContain("last verified 2026-04-29");
    expect(response.summary).toContain("Freshness: verified");
    expect(response.sourceConfidence).toMatchObject({
      status: "fresh",
      label: "Fresh official source match",
      checkedAt: "2026-04-29",
    });
    expect(response.citations.map((citation) => citation.label)).toEqual(
      expect.arrayContaining([
        "ECI Press Note 23, General Elections 2024",
        "ECI Lok Sabha Election Results 2024",
      ]),
    );
  });

  it("asks for jurisdiction before local timeline lookup", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "What is my constituency polling date?",
      intent: "timeline",
    });

    expect(response.mode).toBe("timeline");
    expect(response.title).toContain("Share your state");
    expect(response.steps[0]).toContain("state or UT");
    expect(response.sourceConfidence?.status).toBe("jurisdiction_mismatch");
  });

  it("surfaces no-data jurisdictions in timeline answers", () => {
    const response = buildBaseAssistantResponse({
      contractVersion: "2",
      question: "Show the election timeline for my state.",
      intent: "timeline",
      timelineContext: {
        stateOrUt: "Goa",
      },
    });

    expect(response.mode).toBe("timeline");
    expect(response.title).toContain("No loaded official timeline");
    expect(response.summary).toContain("No verified timeline record is loaded for Goa");
    expect(response.safetyNotice).toContain("degrade visibly");
    expect(response.sourceConfidence?.status).toBe("unavailable");
  });

  it("surfaces stale timeline source confidence when official records are stale", () => {
    const officialElectionDataset = getOfficialElectionDataset();
    const stalePhase = {
      ...officialElectionDataset.domainModel.phases.find(
        (phase) => phase.id === "ge-2024-up-varanasi-poll",
      )!,
      freshnessStatus: "stale" as const,
      freshnessReason: "Stale fixture for confidence state coverage.",
    };
    const staleDataset: OfficialElectionDataset = {
      ...officialElectionDataset,
      timelineRecords: [stalePhase],
      domainModel: {
        ...officialElectionDataset.domainModel,
        phases: [stalePhase],
      },
    };
    const decision = buildDeterministicAssistantDecision(
      {
        contractVersion: "2",
        question: "When did Varanasi vote?",
        intent: "timeline",
        timelineContext: {
          stateOrUt: "Uttar Pradesh",
          constituency: "Varanasi",
        },
      },
      staleDataset,
    );

    expect(decision.sourceConfidence).toMatchObject({
      status: "stale",
      label: "Stale source risk",
    });
  });
});
