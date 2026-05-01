import { Type, type FunctionDeclaration } from "@google/genai";
export const ASSISTANT_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "translate_text",
    description:
      "Translate election-related text into one of 12 supported Indian languages. " +
      "Use when a user asks for information in a specific language or mentions needing " +
      "content in Hindi, Bengali, Telugu, Tamil, Marathi, Gujarati, Kannada, Malayalam, " +
      "Punjabi, Odia, or Urdu.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: {
          type: Type.STRING,
          description: "The text to translate.",
        },
        targetLanguage: {
          type: Type.STRING,
          description:
            "ISO 639-1 language code for the target language. " +
            "Supported: hi (Hindi), bn (Bengali), te (Telugu), mr (Marathi), " +
            "ta (Tamil), gu (Gujarati), kn (Kannada), ml (Malayalam), " +
            "pa (Punjabi), or (Odia), ur (Urdu).",
          enum: ["hi", "bn", "te", "mr", "ta", "gu", "kn", "ml", "pa", "or", "ur"],
        },
      },
      required: ["text", "targetLanguage"],
    },
  },
  {
    name: "find_polling_booth",
    description:
      "Explain how to find an official polling booth or election office through ECI/state " +
      "election services. This tool does not assign, verify, or discover a user's booth and " +
      "must not use generic map search as election truth.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        location: {
          type: Type.STRING,
          description:
            "Optional area, address, constituency, or already verified official destination context.",
        },
        searchType: {
          type: Type.STRING,
          description:
            "The official lookup path requested. Use official_booth_lookup for assigned booth questions.",
          enum: ["official_booth_lookup", "official_election_office", "voter_service_portal"],
        },
      },
      required: ["location"],
    },
  },
  {
    name: "check_voter_eligibility",
    description:
      "Check if a person is eligible to vote in Indian elections based on " +
      "their age, citizenship, and other criteria. Use when a user asks about " +
      "eligibility, age requirements, or whether they can vote.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        age: {
          type: Type.NUMBER,
          description: "The person's age in years.",
        },
        isCitizen: {
          type: Type.BOOLEAN,
          description: "Whether the person is an Indian citizen.",
        },
        hasResidencyProof: {
          type: Type.BOOLEAN,
          description: "Whether the person has proof of ordinary residence in their constituency.",
        },
      },
      required: ["age"],
    },
  },
  {
    name: "get_election_timeline",
    description:
      "Get key dates, deadlines, and milestones for upcoming Indian elections. " +
      "Use when a user asks about election dates, registration deadlines, " +
      "polling schedules, or counting day information.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        electionType: {
          type: Type.STRING,
          description: "The type of election to get timeline for.",
          enum: ["lok_sabha", "rajya_sabha", "state_assembly", "panchayat", "municipal", "general"],
        },
        state: {
          type: Type.STRING,
          description: "Optional state name to filter state-specific election timelines.",
        },
        constituency: {
          type: Type.STRING,
          description:
            "Optional constituency name. Include state when using this to avoid ambiguous matches.",
        },
      },
    },
  },
  {
    name: "search_election_faq",
    description:
      "Search the election knowledge base for relevant FAQs using semantic " +
      "similarity. Use when a user asks a general question about Indian " +
      "elections that might match existing FAQ content.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: "The search query to find relevant election FAQs.",
        },
        maxResults: {
          type: Type.NUMBER,
          description: "Maximum number of FAQ results to return. Defaults to 3.",
        },
      },
      required: ["query"],
    },
  },
];
