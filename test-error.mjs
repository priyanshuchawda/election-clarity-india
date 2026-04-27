import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: "bad_key" });
try {
  await ai.models.generateContent({ model: "gemini-2.5-flash", contents: "test" });
} catch (e) {
  console.log("Message:", e.message);
}
