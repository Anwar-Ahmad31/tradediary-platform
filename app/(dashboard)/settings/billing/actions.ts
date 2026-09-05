"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { stripe, STRIPE_PRO_PRICE_ID } from "@/lib/stripe";

async function getUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHENTICATED");
  }
  return session.user.id;
}

/** Best-effort app origin for Checkout/Portal return URLs — falls back to
 *  NEXT_PUBLIC_APP_URL if request headers aren't available for some reason. */
async function getOrigin(): Promise<string> {
  const h = headers();
  const host = h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  if (host) return `${proto}://${host}`;
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

/**
 * "Upgrade to Pro" — starts a Stripe Checkout session for the Pro plan and
 * redirects to Stripe's hosted payment page. Creates a Stripe Customer for
 * this user on first call (lazily, not at signup) and stores it on `User`
 * so the webhook handler can map events back to a user by customer id.
 * `User.plan` is deliberately NOT set here — it only ever changes from the
 * webhook, once Stripe confirms the subscription actually exists.
 */
export async function createCheckoutSession(): Promise<void> {
  const userId = await getUserId();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true, stripeCustomerId: true },
  });
  if (!user) throw new Error("User not found");

  if (!STRIPE_PRO_PRICE_ID) {
    throw new Error("STRIPE_PRO_PRICE_ID is not configured.");
  }

  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.name,
      metadata: { userId },
    });
    customerId = customer.id;
    await prisma.user.update({
      where: { id: userId },
      data: { stripeCustomerId: customerId },
    });
  }

  const origin = await getOrigin();
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: STRIPE_PRO_PRICE_ID, quantity: 1 }],
    success_url: `${origin}/settings/billing?checkout=success`,
    cancel_url: `${origin}/settings/billing?checkout=cancelled`,
    // Belt-and-suspenders alongside the stored stripeCustomerId — lets the
    // webhook resolve the user even in the (rare) case a customer id
    // somehow doesn't match on lookup.
    client_reference_id: userId,
  });

  if (!session.url) {
    throw new Error("Stripe did not return a Checkout URL.");
  }
  redirect(session.url);
}

/**
 * "Manage Billing" — opens the Stripe-hosted customer portal, where the
 * user can update payment methods, view invoices, or cancel. Cancelling
 * there fires `customer.subscription.deleted`/`.updated`, handled by the
 * webhook — this action itself never changes `User.plan`.
 */
export async function createPortalSession(): Promise<void> {
  const userId = await getUserId();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true },
  });

  if (!user?.stripeCustomerId) {
    throw new Error("No billing account yet — upgrade to Pro first.");
  }

  const origin = await getOrigin();
  const portalSession = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${origin}/settings/billing`,
  });

  redirect(portalSession.url);
}
