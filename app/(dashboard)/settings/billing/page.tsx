import { CheckCircle2, CreditCard } from "lucide-react";
export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { getUserBilling, isPaidPlan } from "@/lib/queries/billing";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { createCheckoutSession, createPortalSession } from "./actions";

export const metadata = {
  title: "Billing — TradeDiary",
};

const PRO_FEATURES = [
  "Unlimited PDF performance reports",
  "Priority support",
  "Everything in Free",
];

export default async function BillingPage({
  searchParams,
}: {
  searchParams: { checkout?: string; feature?: string };
}) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const billing = await getUserBilling(userId);
  const isPro = isPaidPlan(billing.plan);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Billing</h1>
        <p className="text-sm text-text-secondary">
          Manage your TradeDiary plan and payment details.
        </p>
      </div>

      {searchParams.checkout === "success" && (
        <div className="rounded-card border border-profit/30 bg-profit/10 p-4 text-sm text-profit">
          Payment received — your plan will update within a few seconds once Stripe confirms
          the subscription.
        </div>
      )}
      {searchParams.checkout === "cancelled" && (
        <div className="rounded-card border border-border bg-surface-elevated p-4 text-sm text-text-secondary">
          Checkout was cancelled — no charge was made.
        </div>
      )}
      {searchParams.feature === "pdf-report" && !isPro && (
        <div className="rounded-card border border-primary/30 bg-primary/10 p-4 text-sm text-text-primary">
          PDF performance reports are a Pro feature — upgrade below to unlock exporting.
        </div>
      )}

      <div className="rounded-card border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-text-secondary">Current plan</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-lg font-semibold text-text-primary">
                {billing.plan === "FREE" ? "Free" : billing.plan === "PRO" ? "Pro" : "Team"}
              </span>
              <Badge tone={isPro ? "primary" : "neutral"}>{billing.plan}</Badge>
            </div>
            {isPro && billing.stripeCurrentPeriodEnd && (
              <p className="mt-1 text-xs text-text-secondary">
                Renews {billing.stripeCurrentPeriodEnd.toLocaleDateString()}
              </p>
            )}
          </div>
          <CreditCard size={28} className="text-text-secondary" />
        </div>

        <div className="mt-6 flex gap-3">
          {!isPro && (
            <form action={createCheckoutSession}>
              <button type="submit" className={buttonVariants("primary", "md")}>
                Upgrade to Pro
              </button>
            </form>
          )}
          {billing.stripeCustomerId && (
            <form action={createPortalSession}>
              <button type="submit" className={buttonVariants("outline", "md")}>
                Manage Billing
              </button>
            </form>
          )}
        </div>
      </div>

      {!isPro && (
        <div className="rounded-card border border-border bg-surface p-6">
          <p className="text-sm font-semibold text-text-primary">Pro includes</p>
          <ul className="mt-3 space-y-2">
            {PRO_FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-2 text-sm text-text-secondary">
                <CheckCircle2 size={16} className="shrink-0 text-primary" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
