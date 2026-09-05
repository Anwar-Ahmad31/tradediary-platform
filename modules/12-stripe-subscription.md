# Module 12 — Stripe Subscription

## Goal
Turn the app into a real SaaS: Free vs Pro plans, gated by Stripe
subscription status.

## Context (already exists)
- `prisma/schema.prisma` → `User.plan` field already exists (enum `Plan`:
  FREE, PRO, TEAM) — reuse this field to gate features, don't add a
  parallel plan field.
- No Stripe package in `package.json` yet — add `stripe` (and, if using
  hosted Checkout, no extra frontend package needed).
- `.env.example` will need Stripe keys added — extend it, don't create a
  separate env file.

## Requirements
1. Add Stripe env vars to `.env.example`
   (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
   `STRIPE_PRO_PRICE_ID`).
2. Checkout flow: "Upgrade to Pro" button → Stripe Checkout session →
   redirect to Stripe-hosted payment page.
3. Webhook handler (`app/api/webhooks/stripe/route.ts`) that listens for
   subscription created/updated/cancelled events and updates `User.plan`
   accordingly. Verify the webhook signature — don't trust unverified
   payloads.
4. Billing settings page (`app/(dashboard)/settings/billing/page.tsx`)
   showing current plan and a link to the Stripe customer portal for
   managing/cancelling.
5. Define and enforce at least one real Free-vs-Pro gate (e.g. CSV import
   or PDF export from Modules 10/11 is Pro-only) — implement the check
   server-side, not just hidden in the UI.

## Acceptance criteria
- Completing Stripe Checkout (test mode) correctly updates `User.plan` to
  PRO via the webhook.
- Cancelling in the Stripe customer portal correctly downgrades the user
  back to FREE.
- The chosen gated feature is actually blocked server-side for FREE users,
  not just visually hidden.
- Webhook signature verification is in place (reject unsigned/invalid
  requests).

## Constraints
- Use Stripe test mode/test keys throughout — never assume live keys.
- Don't build a full pricing-page marketing site in this module — a
  functional upgrade button + billing settings is enough.

## When done
Update `PROGRESS.md`: check off Module 12, note which feature was chosen
as the Pro gate.
