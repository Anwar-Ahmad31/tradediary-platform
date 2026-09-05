"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { z } from "zod";

export type ProfileActionResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

async function getUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHENTICATED");
  }
  return session.user.id;
}

const profileSchema = z.object({
  baseCurrency: z
    .string()
    .trim()
    .length(3, "Use a 3-letter currency code, e.g. INR")
    .transform((v) => v.toUpperCase())
    .optional(),
  startingBalance: z.coerce.number().min(0, "Must be 0 or more"),
  timezone: z.string().trim().min(1, "Required"),
});

/**
 * Updates the same three User fields onboarding sets. `startingBalance`
 * and `timezone` are always editable; `baseCurrency` is only accepted
 * while the user has zero trades — once trades exist, changing it would
 * relabel their historical P&L with a different currency symbol without
 * converting any of the underlying numbers, which is actively misleading
 * rather than a real conversion. The field is disabled client-side too
 * (see profile-form.tsx), this is the server-side backstop.
 */
export async function updateProfile(input: unknown): Promise<ProfileActionResult> {
  const userId = await getUserId();

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const tradeCount = await prisma.trade.count({ where: { userId } });

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        startingBalance: parsed.data.startingBalance,
        timezone: parsed.data.timezone,
        ...(tradeCount === 0 && parsed.data.baseCurrency
          ? { baseCurrency: parsed.data.baseCurrency }
          : {}),
      },
    });
  } catch (err) {
    console.error("updateProfile failed:", err);
    return { success: false, error: "Could not save your changes. Please try again." };
  }

  revalidatePath("/settings/profile");
  revalidatePath("/dashboard");
  return { success: true };
}
