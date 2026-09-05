import { z } from "zod";

/**
 * Zod schema mirroring the `Strategy` model in prisma/schema.prisma.
 * `rules` is stored as freeform text, one rule per line — the strategy
 * detail page (Module 09) splits on newlines to render it as a checklist.
 */
export const strategyFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80, "Name looks too long"),
  description: z.string().trim().max(2000, "Description is too long").optional(),
  rules: z.string().trim().max(5000, "Rules are too long").optional(),
});

export type StrategyFormInput = z.infer<typeof strategyFormSchema>;

export const updateStrategySchema = strategyFormSchema.and(
  z.object({ id: z.string().uuid() })
);
