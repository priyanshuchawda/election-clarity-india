import { describe, it, expect } from "vitest";

import {
  SUPPORTED_LANGUAGES,
  isSupportedLanguage,
  getSupportedLanguages,
} from "../apps/web/lib/google-services/translation-service";

describe("Google Cloud Translation Service", () => {
  describe("SUPPORTED_LANGUAGES", () => {
    it("supports at least 10 Indian languages", () => {
      const languageCodes = Object.keys(SUPPORTED_LANGUAGES);
      expect(languageCodes.length).toBeGreaterThanOrEqual(10);
    });

    it("includes English as the base language", () => {
      expect(SUPPORTED_LANGUAGES).toHaveProperty("en");
    });

    it("includes major Indian languages", () => {
      const required = ["hi", "bn", "te", "ta", "mr", "gu", "kn", "ml"];
      required.forEach((lang) => {
        expect(SUPPORTED_LANGUAGES).toHaveProperty(lang);
      });
    });
  });

  describe("isSupportedLanguage", () => {
    it("returns true for supported languages", () => {
      expect(isSupportedLanguage("hi")).toBe(true);
      expect(isSupportedLanguage("en")).toBe(true);
      expect(isSupportedLanguage("ta")).toBe(true);
    });

    it("returns false for unsupported languages", () => {
      expect(isSupportedLanguage("zh")).toBe(false);
      expect(isSupportedLanguage("fr")).toBe(false);
      expect(isSupportedLanguage("")).toBe(false);
    });
  });

  describe("getSupportedLanguages", () => {
    it("returns all languages with code and name", () => {
      const languages = getSupportedLanguages();
      expect(languages.length).toBeGreaterThanOrEqual(10);
      languages.forEach((lang) => {
        expect(lang).toHaveProperty("code");
        expect(lang).toHaveProperty("name");
        expect(lang.code.length).toBeGreaterThanOrEqual(2);
        expect(lang.name.length).toBeGreaterThan(0);
      });
    });
  });
});
