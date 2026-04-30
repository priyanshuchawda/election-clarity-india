/**
 * Google Calendar Deep-Link Integration
 *
 * Generates Google Calendar event URLs for Indian election deadlines
 * and key dates. No OAuth required — uses Google Calendar URL schema
 * for one-click "Add to Calendar" functionality.
 *
 * @module google-services/calendar-deeplinks
 * @see https://calendar.google.com/calendar/render — Google Calendar deep-link API
 */

/** Supported election event types for calendar reminders. */
export type ElectionCalendarEventType =
  | "registration_deadline"
  | "nomination_filing"
  | "campaign_end"
  | "polling_day"
  | "counting_day"
  | "results_day"
  | "voter_id_collection"
  | "custom";

/** Input for generating a Google Calendar deep-link. */
export interface CalendarDeepLinkInput {
  /** Event title displayed in Google Calendar. */
  title: string;
  /** Event description with election-specific details. */
  description: string;
  /** ISO 8601 date string (YYYY-MM-DD) for the event start. */
  startDate: string;
  /** ISO 8601 date string (YYYY-MM-DD) for the event end. Defaults to startDate. */
  endDate?: string;
  /** Physical location or virtual reference for the event. */
  location?: string;
  /** IANA timezone used by Google Calendar. Defaults to Asia/Kolkata for Indian elections. */
  timeZone?: string;
  /** The type of election event for structured metadata. */
  eventType?: ElectionCalendarEventType;
}

/** Result of a Google Calendar deep-link generation. */
export interface CalendarDeepLinkResult {
  /** The generated Google Calendar deep-link URL. */
  url: string;
  /** The event title used in the deep-link. */
  title: string;
  /** The event type classification. */
  eventType: ElectionCalendarEventType;
  /** Whether the deep-link was successfully generated. */
  success: boolean;
}

/**
 * Predefined election calendar templates for common Indian election events.
 * These provide structured defaults for the most common election deadlines.
 */
export const ELECTION_CALENDAR_TEMPLATES: Record<
  Exclude<ElectionCalendarEventType, "custom">,
  { titlePrefix: string; descriptionSuffix: string }
> = {
  registration_deadline: {
    titlePrefix: "🗳️ Voter Registration Deadline",
    descriptionSuffix:
      "Last date to register or update your voter registration. Visit https://voters.eci.gov.in/ to complete your registration.",
  },
  nomination_filing: {
    titlePrefix: "📝 Nomination Filing Deadline",
    descriptionSuffix:
      "Last date for candidates to file nominations with the Returning Officer. Check https://eci.gov.in for constituency details.",
  },
  campaign_end: {
    titlePrefix: "📢 Campaign Period Ends",
    descriptionSuffix:
      "Campaigning must stop 48 hours before polling. Silence period begins. Source: Election Commission of India.",
  },
  polling_day: {
    titlePrefix: "🗳️ Polling Day",
    descriptionSuffix:
      "Cast your vote between 7:00 AM and 6:00 PM. Carry your EPIC (Voter ID) or approved photo ID. Find your booth: https://electoralsearch.eci.gov.in/",
  },
  counting_day: {
    titlePrefix: "📊 Vote Counting Day",
    descriptionSuffix:
      "Counting begins at designated centres. Results declared constituency-by-constituency. Track live: https://results.eci.gov.in/",
  },
  results_day: {
    titlePrefix: "📊 Election Results",
    descriptionSuffix:
      "Official results available at https://results.eci.gov.in/. Formation of government follows.",
  },
  voter_id_collection: {
    titlePrefix: "🪪 Voter ID Collection",
    descriptionSuffix:
      "Collect your EPIC (Electoral Photo Identity Card) from your local ERO office. Carry address proof and passport photo.",
  },
};

/**
 * Format a date string to Google Calendar's required format (YYYYMMDD).
 *
 * @param dateStr - ISO 8601 date string (YYYY-MM-DD).
 * @returns Formatted date string for Google Calendar URL.
 */
function formatCalendarDate(dateStr: string): string {
  return dateStr.replace(/-/g, "");
}

/**
 * Validate a date string is in YYYY-MM-DD format.
 *
 * @param dateStr - The date string to validate.
 * @returns True if the date is valid.
 */
function isValidDateString(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && !isNaN(Date.parse(dateStr));
}

/**
 * Generate a Google Calendar deep-link URL for an election event.
 *
 * Uses the Google Calendar URL schema to create a pre-filled event
 * that users can add with one click. No OAuth or API key required.
 *
 * @param input - The calendar event input data.
 * @returns A CalendarDeepLinkResult with the generated URL.
 *
 * @example
 * ```typescript
 * const result = generateCalendarDeepLink({
 *   title: "Lok Sabha 2026 — Polling Day Phase 1",
 *   description: "Vote at your assigned polling booth. Carry voter ID.",
 *   startDate: "2026-04-15",
 *   location: "Your assigned polling booth",
 *   eventType: "polling_day",
 * });
 * // result.url → "https://calendar.google.com/calendar/render?action=TEMPLATE&..."
 * ```
 */
export function generateCalendarDeepLink(input: CalendarDeepLinkInput): CalendarDeepLinkResult {
  const eventType = input.eventType ?? "custom";

  if (!input.title.trim() || !isValidDateString(input.startDate)) {
    return {
      url: "",
      title: input.title,
      eventType,
      success: false,
    };
  }

  const endDate =
    input.endDate && isValidDateString(input.endDate) ? input.endDate : input.startDate;

  const startFormatted = formatCalendarDate(input.startDate);
  const endFormatted = formatCalendarDate(endDate);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates: `${startFormatted}/${endFormatted}`,
    details: input.description,
    ctz: input.timeZone ?? "Asia/Kolkata",
  });

  if (input.location) {
    params.set("location", input.location);
  }

  // Add source attribution
  params.set("sf", "true");
  params.set("output", "xml");

  return {
    url: `https://calendar.google.com/calendar/render?${params.toString()}`,
    title: input.title,
    eventType,
    success: true,
  };
}

/**
 * Generate a Google Calendar deep-link from a predefined election template.
 *
 * Combines the structured template defaults with user-provided specifics
 * like dates and locations for common Indian election events.
 *
 * @param eventType - The type of election event.
 * @param startDate - ISO 8601 date string for the event.
 * @param options - Optional overrides for title suffix, location, and end date.
 * @returns A CalendarDeepLinkResult with the generated URL.
 */
export function generateTemplateCalendarLink(
  eventType: Exclude<ElectionCalendarEventType, "custom">,
  startDate: string,
  options?: {
    titleSuffix?: string;
    location?: string;
    endDate?: string;
    customDescription?: string;
    timeZone?: string;
  },
): CalendarDeepLinkResult {
  const template = ELECTION_CALENDAR_TEMPLATES[eventType];

  const title = options?.titleSuffix
    ? `${template.titlePrefix} — ${options.titleSuffix}`
    : template.titlePrefix;

  const description = options?.customDescription
    ? `${options.customDescription}\n\n${template.descriptionSuffix}`
    : template.descriptionSuffix;

  return generateCalendarDeepLink({
    title,
    description,
    startDate,
    endDate: options?.endDate,
    location: options?.location,
    timeZone: options?.timeZone,
    eventType,
  });
}
