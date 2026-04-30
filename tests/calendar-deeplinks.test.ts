import { describe, it, expect } from "vitest";

import {
  generateCalendarDeepLink,
  generateTemplateCalendarLink,
  ELECTION_CALENDAR_TEMPLATES,
} from "../apps/web/lib/google-services/calendar-deeplinks";

describe("Google Calendar Deep-Link Integration", () => {
  describe("generateCalendarDeepLink", () => {
    it("generates a valid Google Calendar URL for an election event", () => {
      const result = generateCalendarDeepLink({
        title: "Lok Sabha 2026 — Polling Day",
        description: "Cast your vote at your assigned polling booth.",
        startDate: "2026-04-15",
        location: "New Delhi, India",
        eventType: "polling_day",
      });

      expect(result.success).toBe(true);
      expect(result.url).toContain("https://calendar.google.com/calendar/render");
      expect(result.url).toContain("action=TEMPLATE");
      expect(result.url).toContain("Lok+Sabha+2026");
      expect(result.url).toContain("ctz=Asia%2FKolkata");
      expect(result.eventType).toBe("polling_day");
    });

    it("includes location in the generated URL when provided", () => {
      const result = generateCalendarDeepLink({
        title: "Registration Deadline",
        description: "Last day to register.",
        startDate: "2026-03-01",
        location: "Mumbai, Maharashtra",
      });

      expect(result.success).toBe(true);
      expect(result.url).toContain("location=");
      expect(result.url).toContain("Mumbai");
    });

    it("returns failure for invalid date", () => {
      const result = generateCalendarDeepLink({
        title: "Test",
        description: "Test",
        startDate: "invalid-date",
      });

      expect(result.success).toBe(false);
      expect(result.url).toBe("");
    });

    it("returns failure for empty title", () => {
      const result = generateCalendarDeepLink({
        title: "",
        description: "Test",
        startDate: "2026-04-15",
      });

      expect(result.success).toBe(false);
    });

    it("defaults eventType to custom when not provided", () => {
      const result = generateCalendarDeepLink({
        title: "Custom Event",
        description: "Custom",
        startDate: "2026-05-01",
      });

      expect(result.eventType).toBe("custom");
    });

    it("allows an explicit timezone override", () => {
      const result = generateCalendarDeepLink({
        title: "Custom timezone event",
        description: "Test",
        startDate: "2026-05-01",
        timeZone: "UTC",
      });

      expect(result.url).toContain("ctz=UTC");
    });
  });

  describe("generateTemplateCalendarLink", () => {
    it("generates a polling day template link", () => {
      const result = generateTemplateCalendarLink("polling_day", "2026-04-15", {
        titleSuffix: "Phase 1",
        location: "Your local polling booth",
      });

      expect(result.success).toBe(true);
      expect(result.url).toContain("calendar.google.com");
      expect(result.eventType).toBe("polling_day");
    });

    it("generates a registration deadline template link", () => {
      const result = generateTemplateCalendarLink("registration_deadline", "2026-02-28");

      expect(result.success).toBe(true);
      expect(result.url).toContain("Registration");
    });
  });

  describe("ELECTION_CALENDAR_TEMPLATES", () => {
    it("covers all standard election event types", () => {
      const expectedTypes = [
        "registration_deadline",
        "nomination_filing",
        "campaign_end",
        "polling_day",
        "counting_day",
        "results_day",
        "voter_id_collection",
      ];

      expectedTypes.forEach((type) => {
        expect(ELECTION_CALENDAR_TEMPLATES).toHaveProperty(type);
        expect(
          ELECTION_CALENDAR_TEMPLATES[type as keyof typeof ELECTION_CALENDAR_TEMPLATES].titlePrefix,
        ).toBeTruthy();
        expect(
          ELECTION_CALENDAR_TEMPLATES[type as keyof typeof ELECTION_CALENDAR_TEMPLATES]
            .descriptionSuffix,
        ).toBeTruthy();
      });
    });
  });
});
