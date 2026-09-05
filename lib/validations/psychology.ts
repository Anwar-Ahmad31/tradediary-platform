import { z } from "zod";

/**
 * Zod schema mirroring the `PsychologyEntry` model in prisma/schema.prisma.
 * One entry per user per calendar day — `date` is a plain "YYYY-MM-DD"
 * string (no time component), enforced unique with `userId` at the DB
 * level; createOrUpdatePsychologyEntry() upserts on that pair rather than
 * requiring a separate create/update split like Trade/Tag/Strategy do.
 */
export const psychologyEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  moodRating: z.coerce.number().int().min(1).max(5),
  energyLevel: z.coerce.number().int().min(1).max(5),
  disciplineScore: z.coerce.number().int().min(1).max(5),
  sleepHours: z.coerce.number().min(0).max(24).optional(),
  preMarketNotes: z.string().trim().max(2000, "Too long").optional(),
  reflection: z.string().trim().max(2000, "Too long").optional(),
});

export type PsychologyEntryInput = z.infer<typeof psychologyEntrySchema>;
