import { z } from "zod";

/**
 * Onboarding's profile-setup step (Module 13) — sets three `User` fields
 * that already existed in the schema but had no UI to set them until now
 * (see CLAUDE.md's "Decisions already made"). No new columns; this is
 * purely a UI/flow addition per Module 13's "polish, not new data models"
 * constraint.
 */
export const onboardingSetupSchema = z.object({
  baseCurrency: z
    .string()
    .trim()
    .length(3, "Use a 3-letter currency code, e.g. INR")
    .transform((v) => v.toUpperCase()),
  startingBalance: z.coerce.number().min(0, "Must be 0 or more"),
  timezone: z.string().trim().min(1, "Required"),
});

export type OnboardingSetupInput = z.infer<typeof onboardingSetupSchema>;
