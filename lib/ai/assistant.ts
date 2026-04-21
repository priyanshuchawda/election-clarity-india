import { maybeEnhanceAssistantResponse } from "@/lib/ai/gemini";
import type { AssistantMode, AssistantResponse } from "@/lib/ai/types";
import {
  getOfficialResourceById,
  getOfficialElectionDataset,
} from "@/lib/election/source-service";
import { classifyQuestion } from "@/lib/safety/classifier";

function getMode(question: string): AssistantMode {
  if (/(candidate|affidavit|assets|criminal cases|party)/i.test(question)) {
    return "candidate_record";
  }

  if (/(timeline|stage|counting|result|notification|nomination)/i.test(question)) {
    return "timeline";
  }

  if (/(evm|vvp|myth|hackable|tamper)/i.test(question)) {
    return "myth_check";
  }

  if (/(what happens if|missing|booth|polling day|slip)/i.test(question)) {
    return "scenario";
  }

  return "guide";
}

function getSharedCitations() {
  return ["voters-portal", "eci-home"]
    .map((resourceId) => getOfficialResourceById(resourceId))
    .filter((resource) => resource !== undefined)
    .map((resource) => ({
      label: resource.title,
      url: resource.url,
    }));
}

function buildBaseResponse(question: string): AssistantResponse {
  const officialElectionDataset = getOfficialElectionDataset();
  const safety = classifyQuestion(question);

  if (safety.refusal) {
    return {
      runtime: {
        source: "refusal",
        attemptedModels: [],
      },
      mode: "refusal",
      title: "I can't help with voting recommendations.",
      summary: safety.notice,
      steps: [
        "Ask about election timelines, polling-day steps, or official candidate information instead.",
        "Use the guide, timeline, or candidate explorer to understand the process safely.",
      ],
      citations: getSharedCitations(),
      lastUpdated: officialElectionDataset.lastCheckedAt,
      safetyNotice: safety.notice,
      usedLiveModel: false,
    };
  }

  const mode = getMode(question);

  if (mode === "timeline") {
    return {
      runtime: {
        source: "template",
        attemptedModels: [],
      },
      mode,
      title: "Current election timeline view",
      summary:
        "This response explains the official process map and points users back to the relevant ECI source surfaces.",
      steps: officialElectionDataset.lifecycleStages.map(
        (stage) => `${stage.label}: ${stage.details}`,
      ),
      citations: getSharedCitations(),
      lastUpdated: officialElectionDataset.lastCheckedAt,
      safetyNotice:
        "Timeline answers are grounded in official source records for the targeted MVP flow.",
      usedLiveModel: false,
    };
  }

  if (mode === "candidate_record") {
    return {
      runtime: {
        source: "template",
        attemptedModels: [],
      },
      mode,
      title: "How to inspect candidate records",
      summary:
        "The candidate explorer keeps the response structured and neutral, focusing on declared fields instead of ranking people.",
      steps: [
        "Open the candidate explorer and use the official affidavit portal instead of summary sites without source links.",
        "Use the affidavit portal reference link for each record when you want the source-side filing workflow.",
        "Avoid treating this data as a recommendation engine; it is meant for inspection, not endorsement.",
      ],
      citations: [
        {
          label: getOfficialResourceById("candidate-affidavit")?.title ??
            "Candidate Affidavit Portal",
          url:
            getOfficialResourceById("candidate-affidavit")?.url ??
            "https://affidavit.eci.gov.in/",
        },
      ],
      lastUpdated: officialElectionDataset.lastCheckedAt,
      safetyNotice:
        "Candidate answers stay neutral and do not rank or recommend candidates.",
      usedLiveModel: false,
    };
  }

  if (mode === "myth_check") {
    return {
      runtime: {
        source: "template",
        attemptedModels: [],
      },
      mode,
      title: "Process myths should be checked against official references",
      summary:
        "Questions about EVM or VVPAT should be handled as neutral clarification requests, not as rumor amplification.",
      steps: [
        "Start with official election references instead of viral claims.",
        "Separate the process question from political argument or persuasion.",
        "Look for the official explanation page before accepting a forwarded claim as true.",
      ],
      citations: [
        {
          label: getOfficialResourceById("myth-vs-reality")?.title ??
            "ECI Myth vs Reality",
          url:
            getOfficialResourceById("myth-vs-reality")?.url ??
            "https://www.eci.gov.in/mythvsreality/",
        },
      ],
      lastUpdated: officialElectionDataset.lastCheckedAt,
      safetyNotice:
        "Myth-check answers should clarify process with citations, not produce opinion or fear-driven content.",
      usedLiveModel: false,
    };
  }

  if (mode === "scenario") {
    return {
      runtime: {
        source: "template",
        attemptedModels: [],
      },
      mode,
      title: "A step-by-step answer for a common voter scenario",
      summary:
        "Scenario responses focus on what a voter should verify next in the official process and what not to assume.",
      steps: [
        "Pause and verify the exact issue rather than guessing from memory or hearsay.",
        "Use the official voter-service or polling-station path to confirm the next valid step.",
        "If the issue remains unresolved, ask polling staff or the official support path for the correct escalation.",
      ],
      citations: getSharedCitations(),
      lastUpdated: officialElectionDataset.lastCheckedAt,
      safetyNotice:
        "This response is grounded in official-source records for the targeted MVP paths.",
      usedLiveModel: false,
    };
  }

  return {
    runtime: {
      source: "template",
      attemptedModels: [],
    },
    mode: "guide",
    title: "Begin with the election guide",
    summary:
      "Guide responses explain the process in simple language and direct users toward official verification paths.",
    steps: officialElectionDataset.guideSections.map(
      (section) => `${section.title}: ${section.summary}`,
    ),
    citations: getSharedCitations(),
    lastUpdated: officialElectionDataset.lastCheckedAt,
    safetyNotice:
      "Guide answers are educational and should never be treated as political advice.",
    usedLiveModel: false,
  };
}

export async function buildAssistantReply(question: string) {
  const base = buildBaseResponse(question);

  if (base.mode === "refusal") {
    return base;
  }

  return maybeEnhanceAssistantResponse(question, base);
}
