import type { OfficialGroundingDestinationRecord } from "@/lib/google-services/official-destination-schema";

export const OFFICIAL_GROUNDING_DESTINATIONS = [
  {
    recordId: "eci-headquarters",
    sourceResourceId: "eci-home",
    destinationLabel: "Election Commission of India headquarters",
    destinationAddress: "Nirvachan Sadan, Ashoka Road, New Delhi 110001, India",
    jurisdiction: "India",
    purpose:
      "National election-process help, official ECI service escalation, and commission-level references.",
    aliases: [
      "election commission office",
      "election commission of india office",
      "election commission of india headquarters",
      "eci office",
      "eci headquarters",
      "nirvachan sadan",
      "india",
      "national",
    ],
  },
  {
    recordId: "ceo-maharashtra-office",
    sourceResourceId: "ceo-maharashtra",
    destinationLabel: "Chief Electoral Officer, Maharashtra office",
    destinationAddress:
      "Chief Electoral Officer Maharashtra, Mantralaya, Mumbai, Maharashtra, India",
    jurisdiction: "Maharashtra",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Maharashtra election notices.",
    aliases: ["maharashtra", "mumbai", "ceo maharashtra", "chief electoral officer maharashtra"],
  },
  {
    recordId: "ceo-delhi-office",
    sourceResourceId: "ceo-delhi",
    destinationLabel: "Chief Electoral Officer, Delhi office",
    destinationAddress: "Chief Electoral Officer Delhi, Delhi, India",
    jurisdiction: "Delhi",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Delhi election notices.",
    aliases: ["delhi", "nct delhi", "ceo delhi", "chief electoral officer delhi"],
  },
  {
    recordId: "ceo-karnataka-office",
    sourceResourceId: "ceo-karnataka",
    destinationLabel: "Chief Electoral Officer, Karnataka office",
    destinationAddress:
      "Chief Electoral Officer Karnataka, Nirvachana Nilaya, Sheshadri Road, Bengaluru, Karnataka, India",
    jurisdiction: "Karnataka",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Karnataka election notices.",
    aliases: [
      "karnataka",
      "bengaluru",
      "bangalore",
      "ceo karnataka",
      "chief electoral officer karnataka",
    ],
  },
  {
    recordId: "ceo-tamil-nadu-office",
    sourceResourceId: "ceo-tamil-nadu",
    destinationLabel: "Chief Electoral Officer, Tamil Nadu office",
    destinationAddress:
      "Chief Electoral Officer Tamil Nadu, Secretariat, Fort St. George, Chennai, Tamil Nadu, India",
    jurisdiction: "Tamil Nadu",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Tamil Nadu election notices.",
    aliases: [
      "tamil nadu",
      "tn",
      "chennai",
      "ceo tamil nadu",
      "chief electoral officer tamil nadu",
    ],
  },
  {
    recordId: "ceo-uttar-pradesh-office",
    sourceResourceId: "ceo-uttar-pradesh",
    destinationLabel: "Chief Electoral Officer, Uttar Pradesh office",
    destinationAddress: "Chief Electoral Officer Uttar Pradesh, Lucknow, Uttar Pradesh, India",
    jurisdiction: "Uttar Pradesh",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Uttar Pradesh election notices.",
    aliases: [
      "uttar pradesh",
      "up",
      "lucknow",
      "ceo uttar pradesh",
      "chief electoral officer uttar pradesh",
    ],
  },
  {
    recordId: "ceo-west-bengal-office",
    sourceResourceId: "ceo-west-bengal",
    destinationLabel: "Chief Electoral Officer, West Bengal office",
    destinationAddress: "Chief Electoral Officer West Bengal, Kolkata, West Bengal, India",
    jurisdiction: "West Bengal",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and West Bengal election notices.",
    aliases: [
      "west bengal",
      "bengal",
      "kolkata",
      "ceo west bengal",
      "chief electoral officer west bengal",
    ],
  },
  {
    recordId: "ceo-kerala-office",
    sourceResourceId: "ceo-kerala",
    destinationLabel: "Chief Electoral Officer, Kerala office",
    destinationAddress:
      "Election Department, Kerala Legislative Complex, Vikas Bhavan P.O., Thiruvananthapuram, Kerala 695033, India",
    jurisdiction: "Kerala",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Kerala election notices.",
    aliases: [
      "kerala",
      "thiruvananthapuram",
      "trivandrum",
      "ceo kerala",
      "chief electoral officer kerala",
    ],
  },
  {
    recordId: "ceo-gujarat-office",
    sourceResourceId: "ceo-gujarat",
    destinationLabel: "Chief Electoral Officer, Gujarat office",
    destinationAddress: "Chief Electoral Officer Gujarat, Gandhinagar, Gujarat, India",
    jurisdiction: "Gujarat",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Gujarat election notices.",
    aliases: ["gujarat", "gandhinagar", "ceo gujarat", "chief electoral officer gujarat"],
  },
  {
    recordId: "ceo-rajasthan-office",
    sourceResourceId: "ceo-rajasthan",
    destinationLabel: "Chief Electoral Officer, Rajasthan office",
    destinationAddress: "Chief Electoral Officer Rajasthan, Jaipur, Rajasthan, India",
    jurisdiction: "Rajasthan",
    purpose:
      "State voter help, electoral-roll services, voter registration support, and Rajasthan election notices.",
    aliases: ["rajasthan", "jaipur", "ceo rajasthan", "chief electoral officer rajasthan"],
  },
] satisfies OfficialGroundingDestinationRecord[];
