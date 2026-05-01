import { z } from "zod";

export const semanticFaqEntrySchema = z
  .object({
    id: z.string().trim().min(1),
    question: z.string().trim().min(1),
    answer: z.string().trim().min(1),
    category: z.string().trim().min(1),
    sourceUrl: z.string().url().optional(),
    sourceLabel: z.string().trim().min(1).optional(),
  })
  .strict();

export type SemanticFaqEntry = z.infer<typeof semanticFaqEntrySchema>;
