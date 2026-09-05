import { z } from "zod";

/**
 * Zod schema mirroring the `Tag` model in prisma/schema.prisma.
 * Uniqueness ([userId, name]) is enforced at the DB level and handled as a
 * friendly error in app/(dashboard)/settings/tags/actions.ts (Prisma P2002),
 * not re-validated here.
 */

export const tagTypeEnum = z.enum(["MISTAKE", "LESSON", "EMOTION", "CUSTOM"]);

export const tagFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(40, "Name looks too long"),
  type: tagTypeEnum.default("CUSTOM"),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a hex color like #6366F1")
    .default("#6366F1"),
});

export type TagFormInput = z.infer<typeof tagFormSchema>;

export const updateTagSchema = tagFormSchema.and(z.object({ id: z.string().uuid() }));
