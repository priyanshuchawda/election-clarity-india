"use client";

import { useId, useState } from "react";
import { Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getFirebaseAppCheckToken } from "@/lib/firebase/app-check";
import {
  getSupportedLanguages,
  type SupportedLanguageCode,
} from "@/lib/google-services/supported-languages";

type TranslationStatus = "idle" | "loading" | "success" | "error";

interface LanguageSelectorProps {
  sourceLabel: string;
  sourceText: string;
}

interface TranslateRouteResponse {
  translatedText?: string;
  targetLanguage?: string;
  success?: boolean;
  usedFallback?: boolean;
  error?: string;
}

export function LanguageSelector({ sourceLabel, sourceText }: LanguageSelectorProps) {
  const languageSelectId = useId();
  const resultId = useId();
  const [targetLanguage, setTargetLanguage] = useState<SupportedLanguageCode>("hi");
  const [status, setStatus] = useState<TranslationStatus>("idle");
  const [translatedText, setTranslatedText] = useState("");
  const [message, setMessage] = useState("");

  async function handleTranslate() {
    setStatus("loading");
    setMessage("Translating selected content...");

    try {
      const appCheckToken = await getFirebaseAppCheckToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (appCheckToken) {
        headers["x-firebase-appcheck"] = appCheckToken;
      }

      const response = await fetch("/api/translate", {
        method: "POST",
        headers,
        body: JSON.stringify({
          text: sourceText,
          targetLanguage,
          sourceLanguage: "en",
        }),
      });
      const payload = (await response.json()) as TranslateRouteResponse;

      if (!response.ok) {
        throw new Error(payload.error ?? "Translation failed.");
      }

      setTranslatedText(payload.translatedText ?? sourceText);
      setStatus("success");
      setMessage(
        payload.usedFallback
          ? "Translation service is unavailable; showing the original English text."
          : "Translation ready.",
      );
    } catch (error) {
      setStatus("error");
      setTranslatedText("");
      setMessage(error instanceof Error ? error.message : "Translation failed.");
    }
  }

  return (
    <section
      aria-labelledby={`${languageSelectId}-heading`}
      className="rounded-[2rem] border border-border/80 bg-panel/95 p-6 md:p-8"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2
            id={`${languageSelectId}-heading`}
            className="flex items-center gap-2 font-serif text-3xl"
          >
            <Languages className="size-6 text-accent" aria-hidden="true" />
            Translate key guidance
          </h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Selected content: {sourceLabel}
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-end">
          <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor={languageSelectId}>
            Language
            <select
              id={languageSelectId}
              className="h-11 rounded-full border border-border bg-background px-4 text-sm text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/70"
              value={targetLanguage}
              onChange={(event) => setTargetLanguage(event.target.value as SupportedLanguageCode)}
            >
              {getSupportedLanguages().map((language) => (
                <option key={language.code} value={language.code}>
                  {language.name}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            onClick={handleTranslate}
            aria-controls={resultId}
            disabled={status === "loading"}
          >
            Translate
          </Button>
        </div>
      </div>

      <div
        id={resultId}
        className="mt-5 rounded-2xl border border-border bg-background/80 p-4 text-sm leading-7"
        role={status === "idle" ? undefined : status === "error" ? "alert" : "status"}
        aria-live={status === "idle" ? undefined : "polite"}
      >
        {translatedText ? (
          <p lang={targetLanguage}>{translatedText}</p>
        ) : (
          <p className="text-muted-foreground">{message || sourceText}</p>
        )}
      </div>
    </section>
  );
}
