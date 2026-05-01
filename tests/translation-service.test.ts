import { describe, it, expect, vi } from "vitest";

import {
  SUPPORTED_LANGUAGES,
  buildTranslationCacheKey,
  isSupportedLanguage,
  getSupportedLanguages,
  resetTranslationCacheForTests,
  translateText,
} from "../apps/web/lib/google-services/translation-service";
import { parseTranslationResponse } from "../apps/web/lib/google-services/translation-response-parser";
import { validateTranslationRequest } from "../apps/web/lib/google-services/translation-validation";

describe("Google Cloud Translation Service", () => {
  afterEach(() => {
    resetTranslationCacheForTests();
  });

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

  describe("translateText provider behavior", () => {
    it("uses SHA-256 cache keys over the full input and language pair", () => {
      const sharedPrefix = "x".repeat(200);
      const first = `${sharedPrefix} first suffix`;
      const second = `${sharedPrefix} second suffix`;

      expect(buildTranslationCacheKey(first, "hi", "en")).toMatch(/^[a-f0-9]{64}$/);
      expect(buildTranslationCacheKey(first, "hi", "en")).not.toBe(
        buildTranslationCacheKey(second, "hi", "en"),
      );
      expect(buildTranslationCacheKey(first, "hi", "en")).not.toBe(
        buildTranslationCacheKey(first, "ta", "en"),
      );
      expect(buildTranslationCacheKey(first, "hi", "en")).not.toBe(
        buildTranslationCacheKey(first, "hi", "ta"),
      );
      expect(buildTranslationCacheKey(first, "hi", "en")).not.toContain(sharedPrefix);
    });

    it("caches successful translations without colliding on shared long prefixes", async () => {
      const sharedPrefix = "Check official voter guidance. ".repeat(8);
      const first = `${sharedPrefix}First unique suffix.`;
      const second = `${sharedPrefix}Second unique suffix.`;
      const fetchImpl = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as { q: string };

        return new Response(
          JSON.stringify({
            data: {
              translations: [
                {
                  translatedText: `hi:${body.q.slice(-20)}`,
                  detectedSourceLanguage: "en",
                },
              ],
            },
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
            },
          },
        );
      });

      const firstResult = await translateText(
        {
          text: first,
          sourceLanguage: "en",
          targetLanguage: "hi",
        },
        {
          apiKey: "test-translation-key",
          fetchImpl: fetchImpl as typeof fetch,
        },
      );
      const secondResult = await translateText(
        {
          text: second,
          sourceLanguage: "en",
          targetLanguage: "hi",
        },
        {
          apiKey: "test-translation-key",
          fetchImpl: fetchImpl as typeof fetch,
        },
      );
      const firstCachedResult = await translateText(
        {
          text: first,
          sourceLanguage: "en",
          targetLanguage: "hi",
        },
        {
          apiKey: "test-translation-key",
          fetchImpl: fetchImpl as typeof fetch,
        },
      );

      expect(firstResult.translatedText).not.toBe(secondResult.translatedText);
      expect(firstCachedResult.translatedText).toBe(firstResult.translatedText);
      expect(fetchImpl).toHaveBeenCalledTimes(2);
    });

    it("falls back safely when the Translation provider times out", async () => {
      const fetchImpl = async (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("aborted", "AbortError"));
          });
        });

      const result = await translateText(
        {
          text: "Carry accepted identification.",
          sourceLanguage: "en",
          targetLanguage: "hi",
        },
        {
          apiKey: "test-translation-key",
          fetchImpl: fetchImpl as typeof fetch,
          timeoutMs: 1,
        },
      );

      expect(result).toMatchObject({
        translatedText: "Carry accepted identification.",
        sourceLanguage: "en",
        targetLanguage: "hi",
        success: false,
        usedFallback: true,
      });
      expect(result.error).toContain("Provider request timed out");
      expect(JSON.stringify(result)).not.toContain("test-translation-key");
    });

    it("does not expose raw provider exception messages in fallback results", async () => {
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const fetchImpl = vi.fn(async () => {
        throw new Error("provider failed for test-translation-key");
      });

      const result = await translateText(
        {
          text: "Carry accepted identification.",
          sourceLanguage: "en",
          targetLanguage: "hi",
        },
        {
          apiKey: "test-translation-key",
          fetchImpl: fetchImpl as typeof fetch,
        },
      );

      expect(result).toMatchObject({
        translatedText: "Carry accepted identification.",
        sourceLanguage: "en",
        targetLanguage: "hi",
        success: false,
        usedFallback: true,
        error: "Translation provider request failed.",
      });
      expect(JSON.stringify(result)).not.toContain("test-translation-key");
      expect(consoleError).toHaveBeenCalled();

      consoleError.mockRestore();
    });
  });

  describe("translation module boundaries", () => {
    it("keeps request validation separate from provider execution", () => {
      expect(validateTranslationRequest({ text: "   ", targetLanguage: "hi" })).toMatchObject({
        ok: false,
        result: {
          translatedText: "",
          success: false,
          usedFallback: false,
        },
      });

      expect(
        validateTranslationRequest({
          text: "Check your registration.",
          sourceLanguage: "en",
          targetLanguage: "hi",
        }),
      ).toMatchObject({
        ok: true,
        request: {
          text: "Check your registration.",
          sourceLanguage: "en",
          targetLanguage: "hi",
        },
      });
    });

    it("parses provider responses without owning fallback policy", async () => {
      await expect(
        parseTranslationResponse(
          new Response(
            JSON.stringify({
              data: {
                translations: [
                  {
                    translatedText: "मतदाता पंजीकरण जांचें.",
                    detectedSourceLanguage: "en",
                  },
                ],
              },
            }),
          ),
        ),
      ).resolves.toEqual({
        ok: true,
        translatedText: "मतदाता पंजीकरण जांचें.",
        detectedSourceLanguage: "en",
      });

      await expect(
        parseTranslationResponse(
          new Response(
            JSON.stringify({
              data: {
                translations: [{}],
              },
            }),
          ),
        ),
      ).resolves.toEqual({
        ok: false,
        error: "Translation API returned empty result.",
      });
    });
  });
});
