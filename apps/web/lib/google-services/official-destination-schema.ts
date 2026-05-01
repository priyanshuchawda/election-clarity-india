import { z } from "zod";

export const officialDestinationSchema = z
  .object({
    recordId: z.string().trim().min(3),
    sourceResourceId: z.string().trim().min(3),
    destinationLabel: z.string().trim().min(3),
    destinationAddress: z.string().trim().min(8),
    jurisdiction: z.string().trim().min(2),
    purpose: z.string().trim().min(8),
    aliases: z.array(z.string().trim().min(1)).min(1),
  })
  .strict();

export type OfficialGroundingDestinationRecord = z.infer<typeof officialDestinationSchema>;
