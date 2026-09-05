import { prisma } from "@/lib/prisma";
import type { Plan } from "@prisma/client";

export interface UserBilling {
  plan: Plan;
  stripeCustomerId: string | null;
  stripeCurrentPeriodEnd: Date | null;
}

/**
 * Fetches the logged-in user's plan + Stripe billing state. Used by the
 * billing settings page (to show current plan / renewal date / whether a
 * customer portal link makes sense yet) AND by the PDF-export Pro gate
 * (`app/(dashboard)/reports/export/pdf/route.ts`) — one query, not a
 * separate lightweight copy, so both always agree on what "Pro" means.
 */
export async function getUserBilling(userId: string): Promise<UserBilling> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, stripeCustomerId: true, stripeCurrentPeriodEnd: true },
  });
  return {
    plan: user?.plan ?? "FREE",
    stripeCustomerId: user?.stripeCustomerId ?? null,
    stripeCurrentPeriodEnd: user?.stripeCurrentPeriodEnd ?? null,
  };
}

/** True for any paid tier — the Pro gate checks this, not `plan === "PRO"`
 *  directly, so a future TEAM plan doesn't need every gate call site updated. */
export function isPaidPlan(plan: Plan): boolean {
  return plan === "PRO" || plan === "TEAM";
}
