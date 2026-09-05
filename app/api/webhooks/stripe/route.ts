import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

// Stripe's SDK needs Node APIs (crypto) not available in the Edge Runtime,
// and signature verification needs the raw request body — same reasoning
// as pdfkit's serverComponentsExternalPackages note in next.config.mjs,
// different problem. Route Handlers don't parse the body automatically
// (unlike the old Pages API routes), so `request.text()` below already
// gives us the untouched raw bytes we need.
export const runtime = "nodejs";

/**
 * POST /api/webhooks/stripe
 *
 * Listens for subscription lifecycle events and keeps `User.plan` in sync.
 * Every request's signature is verified against STRIPE_WEBHOOK_SECRET
 * before any event is trusted or acted on — an unsigned or tampered
 * payload is rejected with 400 before it ever reaches Prisma.
 */
export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  if (!signature) {
    return new NextResponse("Missing stripe-signature header", { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET ?? ""
    );
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return new NextResponse("Invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      // Checkout completed — the subscription now exists. We could set
      // plan=PRO here directly, but instead fetch the subscription and
      // route through the same syncPlanFromSubscription() the
      // subscription.* events use below, so there's exactly one place
      // that decides what a given subscription status means for `plan`.
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription" && session.subscription) {
          const subscriptionId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          await syncPlanFromSubscription(subscription, session.client_reference_id);
        }
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.created": {
        const subscription = event.data.object as Stripe.Subscription;
        await syncPlanFromSubscription(subscription, null);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId =
          typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer.id;
        await prisma.user.updateMany({
          where: { stripeCustomerId: customerId },
          data: {
            plan: "FREE",
            stripeSubscriptionId: null,
            stripeCurrentPeriodEnd: null,
          },
        });
        break;
      }

      default:
        // Unhandled event types are expected (Stripe sends many more than
        // we care about) — no-op, not an error.
        break;
    }
  } catch (err) {
    // Log and 500 so Stripe retries the delivery — swallowing this would
    // silently leave a user's plan out of sync.
    console.error(`Stripe webhook handler failed for ${event.type}:`, err);
    return new NextResponse("Webhook handler error", { status: 500 });
  }

  return NextResponse.json({ received: true });
}

/**
 * Maps a Stripe subscription's status to `User.plan` and writes the
 * subscription id + current period end. Looked up by `stripeCustomerId`
 * first (set when the Checkout Session was created); falls back to
 * `fallbackUserId` (Checkout's `client_reference_id`) only if no user has
 * that customer id yet — covers the edge case where the customer was
 * created outside `createCheckoutSession` (e.g. directly in the Stripe
 * Dashboard for a test).
 */
async function syncPlanFromSubscription(
  subscription: Stripe.Subscription,
  fallbackUserId: string | null
): Promise<void> {
  const customerId =
    typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;

  // active/trialing = paying (or in a trial that will bill) -> Pro.
  // Anything else (past_due, canceled, unpaid, incomplete_expired, etc.)
  // -> Free. past_due isn't given a grace period here — simplest correct
  // behavior for v1; Stripe's own retry/dunning emails handle the nudge.
  const isActive = subscription.status === "active" || subscription.status === "trialing";
  const currentPeriodEnd = new Date(subscription.current_period_end * 1000);

  const data = {
    plan: isActive ? ("PRO" as const) : ("FREE" as const),
    stripeSubscriptionId: isActive ? subscription.id : null,
    stripeCurrentPeriodEnd: isActive ? currentPeriodEnd : null,
  };

  const result = await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data,
  });

  if (result.count === 0 && fallbackUserId) {
    await prisma.user.updateMany({
      where: { id: fallbackUserId },
      data: { ...data, stripeCustomerId: customerId },
    });
  }
}
