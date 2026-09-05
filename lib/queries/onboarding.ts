import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export const ONBOARDING_COOKIE = "onboarding_done";

/**
 * Whether a logged-in user should be redirected to /onboarding instead of
 * the dashboard (Module 13). Deliberately not a `User.onboardedAt` column
 * — Module 13's brief says "don't introduce new data models or business
 * logic," and the existing data already answers this: a user with zero
 * trades who hasn't been through (or explicitly skipped) onboarding this
 * cookie marks it. The cookie check runs first so a returning user with a
 * cold trade count of 0 (e.g. deleted all their trades) doesn't get
 * shown onboarding again on every visit.
 */
export async function shouldShowOnboarding(userId: string): Promise<boolean> {
  const done = cookies().get(ONBOARDING_COOKIE)?.value === "1";
  if (done) return false;

  const tradeCount = await prisma.trade.count({ where: { userId } });
  return tradeCount === 0;
}
