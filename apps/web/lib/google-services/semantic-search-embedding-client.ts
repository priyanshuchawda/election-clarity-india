import { GoogleGenAI } from "@google/genai";
import { formatProviderErrorForLog } from "@shared/provider-error-redaction";

/** The embedding model used for semantic search. */
export const EMBEDDING_MODEL = "gemini-embedding-001";

/** Default embedding dimension for compact storage. */
const EMBEDDING_DIMENSIONS = 768;

/**
 * Generate an embedding for text using the Gemini Embedding API.
 *
 * @param text - The text to embed.
 * @param apiKey - Gemini API key.
 * @returns The embedding vector or null on failure.
 */
export async function generateEmbedding(text: string, apiKey: string): Promise<number[] | null> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const result = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: text,
      config: {
        taskType: "QUESTION_ANSWERING",
        outputDimensionality: EMBEDDING_DIMENSIONS,
      },
    });

    const embedding = result.embeddings?.[0]?.values;
    return embedding ?? null;
  } catch (error) {
    console.error(
      "[SemanticSearch] Embedding generation failed:",
      formatProviderErrorForLog(error, {
        provider: "gemini_embeddings",
        operation: "embedContent",
      }),
    );
    return null;
  }
}
