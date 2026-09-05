import Stripe from "stripe";

// Single Stripe client for the app — Checkout Sessions, the Billing
// Portal, and the webhook handler all import this rather than
// constructing their own `new Stripe(...)`. Use TEST MODE keys
// (sk_test_...) in STRIPE_SECRET_KEY throughout development, per the
// module brief — this file has no notion of test vs live, that's purely
// which key is in the env var.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
  apiVersion: "2024-06-20",
});

/** The single Pro plan's Stripe Price id — the only plan this module sells. */
export const STRIPE_PRO_PRICE_ID = process.env.STRIPE_PRO_PRICE_ID ?? "";
