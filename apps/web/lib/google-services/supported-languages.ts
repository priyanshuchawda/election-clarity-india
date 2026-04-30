export const SUPPORTED_LANGUAGES = {
  en: "English",
  hi: "Hindi (हिन्दी)",
  bn: "Bengali (বাংলা)",
  te: "Telugu (తెలుగు)",
  mr: "Marathi (मराठी)",
  ta: "Tamil (தமிழ்)",
  gu: "Gujarati (ગુજરાતી)",
  kn: "Kannada (ಕನ್ನಡ)",
  ml: "Malayalam (മലയാളം)",
  pa: "Punjabi (ਪੰਜਾਬੀ)",
  or: "Odia (ଓଡ଼ିଆ)",
  ur: "Urdu (اردو)",
} as const;

export type SupportedLanguageCode = keyof typeof SUPPORTED_LANGUAGES;

export function isSupportedLanguage(code: string): code is SupportedLanguageCode {
  return code in SUPPORTED_LANGUAGES;
}

export function getSupportedLanguages(): Array<{ code: SupportedLanguageCode; name: string }> {
  return Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => ({
    code: code as SupportedLanguageCode,
    name,
  }));
}
