# TradeDiary — Project Context

> Keep this file in the project root. Point any AI coding tool here first in
> a new session — it removes the need to re-explain the project from scratch.

## What we're building
A professional trading journal web app. Users log trades (manual entry,
CSV import later), view performance analytics on a dashboard, attach trade
screenshots, tag trades with mistakes/emotions, and organize trades by
strategy.

## Tech stack (locked)
- Next.js 14 (App Router) + TypeScript
- Prisma + PostgreSQL (Neon)
- Auth.js v5 (Google OAuth + email/password with bcrypt) — **JWT sessions**
  (not database sessions — see Decisions below)
- Tailwind CSS + CSS-variable design tokens (`app/globals.css`)
- @tanstack/react-query (client-side data fetching/caching), Zod (validation),
  Recharts (equity curve, discipline trend, and other charts)
- Cloudinary (image/attachment uploads — wired in Module 07)
- Stripe (billing — Module 12), pdfkit (PDF report export — Module 11)
- lucide-react (icons), Framer Motion (mobile nav drawer animation — Module 13;
  date-fns is installed but unused so far)

## Folder conventions (as actually implemented — read this carefully,
## it deviates in a few places from the original Phase-0 plan)
- `app/(dashboard)/...` — all authenticated pages
- `app/(auth)/...` — login/signup pages, own layout, public routes
- `app/(dashboard)/trades/` — **this is the Trade Journal.** List page at
  `/trades`, detail at `/trades/[id]`, create at `/trades/new`, edit at
  `/trades/[id]/edit`. The Sidebar's "Journal" link points at `/trades`,
  not `/journal` — don't reintroduce a `/journal` route.
- `app/(dashboard)/trades/actions.ts` — **all trade server actions live in
  this one file** (`createTrade`, `updateTrade`, `deleteTrade`,
  `getTradeById`, `getTrades`), colocated with the route, NOT in
  `lib/actions/`. Follow this pattern for trade-related actions.
- `lib/actions/auth.ts` — auth actions (signup, logout) DO live under
  `lib/actions/` — that convention is only overridden for `trades`.
- `lib/trade-calculations.ts` — P&L / status derivation helpers (not
  `lib/calculations.ts`).
- `lib/currency.ts` — `formatCurrency()`, the only place display currency
  formatting happens.
- `lib/queries/` — read-only data-fetching helpers that aren't trade
  server actions (e.g. `lib/queries/user.ts` for `getUserCurrency()`,
  `lib/queries/dashboard.ts` for `getDashboardStats()`). Trade CRUD/list
  still lives in `app/(dashboard)/trades/actions.ts` per the rule above —
  this folder is for everything else.
- `lib/constants/` — fixed option lists shared between the Zod schema and
  the UI (e.g. `lib/constants/trade-setups.ts`).
- `lib/queries/analytics-breakdowns.ts` — symbol/strategy/tag/timing/
  calendar breakdowns (Module 06). Reuses `rangeToCutoff()` exported from
  `lib/queries/analytics.ts` - always use that shared helper for any new
  date-range-filtered query, don't reimplement the 30d/90d/all cutoff math.
- `lib/cloudinary.ts` — Cloudinary client config + upload constraints
  (Module 07). `attachmentTypeForMime()` is the single source of truth for
  mapping a file's mime type to both `AttachmentType` (DB) and Cloudinary's
  `resource_type` (image vs raw) - reuse it for any new upload/delete code,
  don't re-derive that mapping elsewhere.
- `lib/stripe.ts` — Stripe client singleton + `STRIPE_PRO_PRICE_ID`
  (Module 12), same pattern as `lib/prisma.ts`/`lib/cloudinary.ts`.
  `lib/queries/billing.ts` (`getUserBilling()`, `isPaidPlan()`) is the one
  place that reads `User.plan`/Stripe fields — used by both the billing
  page and any Pro-gated route, don't add a second copy.
  `app/(dashboard)/settings/billing/actions.ts` — Checkout/Portal session
  creation, colocated with its route per the `trades`/`settings/tags`
  convention. `app/api/webhooks/stripe/route.ts` is the only place
  `User.plan` is ever written from Stripe state — Checkout/Portal actions
  never set it themselves, only the webhook does, after Stripe confirms.
- `app/(dashboard)/trades/export/csv/route.ts`,
  `app/(dashboard)/reports/export/pdf/route.ts` — Route Handlers (Module
  11, and this project's first — everything before this was Server
  Actions). Use a Route Handler, not a Server Action, for anything that
  needs to return a downloadable file with real HTTP headers
  (`Content-Disposition`, `Content-Type`) — Server Actions can't set
  response headers. `getTradesForExport()` lives in
  `app/(dashboard)/trades/actions.ts` (same colocation rule as
  `getTrades()`) and shares its `buildTradeWhere()`/`buildTradeOrderBy()`
  helpers so a filtered export always matches the filtered list view.
  `lib/csv-export.ts` (`buildCsv()`, dependency-free, symmetric to Module
  10's `csv-parser.ts` import-side choice) and `lib/pdf-report.ts`
  (`buildPerformanceReportPdf()`, uses `pdfkit`) hold the actual file
  building — kept out of the route handlers themselves, same "queries/
  builders separated from the route" convention as everywhere else. PDF
  numbers are always derived from `getAnalytics()`'s range-scoped equity
  curve, never from `lib/queries/dashboard.ts`'s `getDashboardStats()`
  (which is all-time only) — see PROGRESS.md's Module 11 note for why
  mixing them would misrepresent a range-labeled report.
- `components/analytics/` — EquityCurveChart, DateRangeSelector (Module
  05), BreakdownTable, TimingCharts, CalendarHeatmap (Module 06).
- `lib/validations/trade.ts` — `tradeFormSchema` (create), `updateTradeSchema`
  (create schema + `id`), `tradeFilterSchema` (list filters/sort/pagination).
- `components/ui/` — reusable presentational primitives (Button, Input,
  Select, Label, Textarea, Badge, StatCard).
- `components/layout/` — Sidebar, Topbar, LogoutButton.
- `components/trades/` — TradeForm, DeleteTradeButton, TradeListView.
- `components/providers/query-provider.tsx` — wraps the app in
  `QueryClientProvider`, mounted in `app/layout.tsx`. Any new client
  component needing `useQuery`/`useMutation` can just use it - the provider
  is already available app-wide.
- `prisma/schema.prisma` — single source of truth for the DB shape.

## Design system
Colors, fonts, and radius are CSS variables in `app/globals.css`, mapped in
`tailwind.config.ts`. Every new component must use these tokens — no
hardcoded hex colors. Fonts: Inter (UI text), JetBrains Mono (numbers/data).

## Decisions already made
- "Trading account" concept is merged into the `User` model for the MVP —
  multi-account support is a later phase, not part of the current schema.
- Analytics views, `Goal`, and `Subscription` tables are intentionally NOT
  in the schema yet — added when those modules are built. `PsychologyEntry`
  **was** added, as of Module 08's dedicated Psychology page.
- Auth uses **JWT sessions**, not database sessions. Reason:
  `middleware.ts` runs in Next.js Edge Runtime, which can't run Prisma.
  Database-backed sessions need a Prisma call on every request (including
  in middleware), which crashes there. JWT is verified by signature only.
  Trade-off: no trivial "logout all devices" — would need a token-blacklist
  table checked in Node-runtime routes if that's ever needed.
- Auth error messages are intentionally generic ("Invalid email or
  password") to avoid email-enumeration — don't make them more specific.
- Options trades store `{ strike, expiry, optionType }` in `Trade.metadata`
  (Json). Other asset classes leave `metadata` null for now.
- Trade list (Module 03) uses React Query (`useQuery` calling the
  `getTrades` server action directly from a Client Component) rather than a
  REST API route or Server-Component + searchParams pattern. Filtering,
  sorting, and pagination all happen in the Prisma query, not in JS after
  fetching everything.
- Delete confirmation is an inline two-step button (click "Delete" → button
  becomes "Yes, delete" + "Cancel"), not a modal dialog.
- Display currency: `User.baseCurrency` now defaults to `"INR"` (was
  `"USD"`). `lib/currency.ts` (`formatCurrency()`) is the single place
  that formats a P&L/price for display — never hardcode `$` or `₹` in a
  component. `lib/queries/user.ts` (`getUserCurrency()`) fetches it
  server-side; pass it down as a `currency` prop to client components
  (`TradeForm`, `TradeListView`) rather than fetching it client-side.
  There's now a Settings UI for this — `/settings/profile`
  (`app/(dashboard)/settings/profile/`) plus the onboarding wizard
  (`/onboarding`, Module 13) both write it. `baseCurrency` specifically
  locks once a user has any trades (enforced server-side in
  `settings/profile/actions.ts`), since changing it after the fact would
  relabel existing P&L numbers with a different symbol rather than
  actually convert them — `startingBalance`/`timezone` stay editable
  anytime.
- `Trade.setup` (new `TradeSetup` enum, `lib/constants/trade-setups.ts`)
  is a separate, constrained field from `notes` — `setup` is "which
  repeatable pattern," `notes` is freeform reasoning for that one trade.
  Don't merge these back into one field.
- Analytics breakdowns (Module 06) live as stacked sections on the
  existing `/analytics` page, not real interactive tabs and not a separate
  route — simplest option satisfying the module brief.
- Tag breakdown counts a multi-tagged trade once per tag (so its pnl
  contributes to every tag it has), not split fractionally across tags.
- Screenshot/document uploads (Module 07) go straight from a Server Action
  to Cloudinary via a base64 data URI — no separate `/api/upload` route.
  `resource_type` (`image` vs `raw`) is derived deterministically from the
  file's mime type via `attachmentTypeForMime()` in `lib/cloudinary.ts`,
  and that same derivation is reused on delete so we never have to guess
  or store an extra column for it.
- Stripe billing (Module 12): `stripeCustomerId` is created lazily on a
  user's first checkout attempt, not at signup — most users never
  subscribe. `User.plan` is only ever written by the webhook handler
  (`app/api/webhooks/stripe/route.ts`), never by the Checkout/Portal
  server actions themselves — the actions only ever redirect to Stripe;
  the plan change is a fact about what Stripe confirms, not what the app
  requested. Subscription status `active`/`trialing` → `PRO`, everything
  else (including `past_due`) → `FREE`, with no separate grace-period
  logic — Stripe's own dunning emails handle that nudge. The one Pro gate
  implemented so far is PDF report export
  (`app/(dashboard)/reports/export/pdf/route.ts`) — CSV import/export
  stayed Free since they're core journaling functionality, not an upsell.

## Working style
- This project is built one module at a time. Each module has its own
  task-brief file in `/modules/`.
- Before writing code for a module, read its brief in full AND read the
  actual current contents of any file it touches — don't assume.
- Never restructure or rename existing files/functions/models unless the
  brief explicitly asks for it. New code integrates with what exists.
- After finishing a module: update `PROGRESS.md` (tick the checklist, add a
  dated note), then stop — don't auto-start the next module.

## How to resume work in a new session / new AI tool
1. Read `PROGRESS.md` for what's done and what's next.
2. Open the task-brief file in `/modules/` for the next unchecked module.
3. Hand that file (plus this one) to the AI tool.
