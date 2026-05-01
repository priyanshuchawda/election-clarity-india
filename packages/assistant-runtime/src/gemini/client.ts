import { GoogleGenAI } from "@google/genai";

import type { GeminiRuntimeConfig } from "../runtime";

let sharedGenAIClient: GoogleGenAI | null = null;
let sharedGenAIConfigKey: string | null = null;

export function getSharedGenAIClient(config: GeminiRuntimeConfig): GoogleGenAI {
  if (sharedGenAIClient && sharedGenAIConfigKey === config.apiKey) {
    return sharedGenAIClient;
  }
  sharedGenAIClient = new GoogleGenAI({ apiKey: config.apiKey });
  sharedGenAIConfigKey = config.apiKey;
  return sharedGenAIClient;
}
