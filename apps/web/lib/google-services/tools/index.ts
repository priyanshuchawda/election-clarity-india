import { executeEligibilityTool } from "./eligibility-tool";
import { executeFaqTool } from "./faq-tool";
import { executePollingBoothTool } from "./polling-booth-tool";
import { executeTimelineTool } from "./timeline-tool";
import { executeTranslateTool } from "./translate-tool";
import type { AssistantToolExecutor } from "./types";

export const toolExecutors: Record<string, AssistantToolExecutor> = {
  translate_text: executeTranslateTool,
  find_polling_booth: executePollingBoothTool,
  check_voter_eligibility: executeEligibilityTool,
  get_election_timeline: executeTimelineTool,
  search_election_faq: executeFaqTool,
};
