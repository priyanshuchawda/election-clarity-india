import type { SemanticFaqEntry } from "@/lib/google-services/semantic-faq-schema";

export const SEMANTIC_FAQ_ENTRIES = [
  {
    id: "eligibility-age",
    question: "What is the minimum age to vote in India?",
    answer:
      "You must be 18 years or older on the qualifying date (1st January of the year of revision of the electoral roll) to be eligible to vote in Indian elections.",
    category: "eligibility",
  },
  {
    id: "registration-online",
    question: "How do I register to vote online in India?",
    answer:
      "Visit the National Voter Service Portal (nvsp.in) and fill out Form 6 online. You need your Aadhaar number, address proof, and passport-sized photograph. You can also use the Voter Helpline App.",
    category: "registration",
  },
  {
    id: "voter-id-card",
    question: "What is an EPIC card and how do I get one?",
    answer:
      "EPIC (Electoral Photo Identity Card) is your Voter ID card issued after successful voter registration. It is your primary identification at the polling booth. You can also use 12 other approved ID proofs.",
    category: "registration",
  },
  {
    id: "polling-booth-find",
    question: "How do I find my polling booth location?",
    answer:
      "Use the Voter Helpline App, the NVSP portal, or visit https://electoralsearch.eci.gov.in/ to find your assigned polling booth based on your registered address.",
    category: "polling",
  },
  {
    id: "evm-vvpat",
    question: "What are EVMs and VVPAT in Indian elections?",
    answer:
      "Electronic Voting Machines (EVMs) are used for casting votes. VVPAT (Voter Verifiable Paper Audit Trail) prints a slip showing your selected candidate for 7 seconds as verification. India uses M3 (third generation) EVMs.",
    category: "voting",
  },
  {
    id: "nota-option",
    question: "What is NOTA in Indian elections?",
    answer:
      "NOTA (None of the Above) is an option on every EVM since 2013. If you choose NOTA, your vote is counted but does not go to any candidate. Even if NOTA gets the most votes, it cannot cause a candidate to lose.",
    category: "voting",
  },
  {
    id: "election-types",
    question: "What types of elections are held in India?",
    answer:
      "India holds elections at multiple levels: Lok Sabha (national parliament), Rajya Sabha (upper house), State Legislative Assembly, Panchayat (village/rural), and Municipal Corporation (urban local body) elections.",
    category: "general",
  },
  {
    id: "postal-ballot",
    question: "Who can use postal ballot in India?",
    answer:
      "Service voters (armed forces, diplomats), election duty personnel, voters above 80 years, PwD voters, and COVID-affected persons can vote by postal ballot using Form 12.",
    category: "voting",
  },
  {
    id: "model-code-conduct",
    question: "What is the Model Code of Conduct?",
    answer:
      "The Model Code of Conduct is a set of guidelines issued by the ECI that comes into effect when elections are announced. It governs the behavior of political parties, candidates, and the government during the election period.",
    category: "process",
  },
  {
    id: "results-tracking",
    question: "How do I track election results in India?",
    answer:
      "Results are declared on counting day at https://results.eci.gov.in/, on Doordarshan, and major news channels. Results are declared constituency-by-constituency throughout the day.",
    category: "results",
  },
  {
    id: "indelible-ink",
    question: "Why is indelible ink used during elections?",
    answer:
      "Indelible ink is applied to the left index finger after voting to prevent duplicate voting. It cannot be easily removed for 48-72 hours. This is a security measure used since India's first general election in 1952.",
    category: "polling",
  },
  {
    id: "complaint-filing",
    question: "How do I file an election complaint?",
    answer:
      "Use the cVIGIL app to report electoral malpractice (booth capturing, bribery, voter intimidation). You can also contact your District Election Officer or call the Voter Helpline at 1950.",
    category: "complaints",
  },
] satisfies SemanticFaqEntry[];
