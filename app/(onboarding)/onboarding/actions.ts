"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { onboardingSetupSchema } from "@/lib/validations/onboarding";
import { ONBOARDING_COOKIE } from "@/lib/queries/onboarding";

export type OnboardingActionResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

async function getUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHENTICATED");
  }
  return session.user.id;
}

function markOnboardingDone(): void {
  cookies().set(ONBOARDING_COOKIE, "1", {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

/** Saves baseCurrency/startingBalance/timezone on the User record and
 * marks onboarding as done. Redirects to /trades/new — completing setup
 * is the strongest natural moment to prompt for the first trade. */
export async function completeOnboardingSetup(
  input: unknown
): Promise<OnboardingActionResult> {
  const userId = await getUserId();

  const parsed = onboardingSetupSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        baseCurrency: parsed.data.baseCurrency,
        startingBalance: parsed.data.startingBalance,
        timezone: parsed.data.timezone,
      },
    });
  } catch (err) {
    console.error("completeOnboardingSetup failed:", err);
    return { success: false, error: "Could not save your setup. Please try again." };
  }

  markOnboardingDone();
  redirect("/trades/new");
}

/** Explicit "skip for now" — no profile changes, just stop showing
 * onboarding and go straight to the (empty) dashboard. */
export async function skipOnboarding(): Promise<void> {
  await getUserId();
  markOnboardingDone();
  redirect("/dashboard");
}
