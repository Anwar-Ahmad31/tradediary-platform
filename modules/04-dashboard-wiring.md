# Module 04 — Wire Dashboard to Real Data

## Goal
Replace the placeholder data in `app/(dashboard)/dashboard/page.tsx` and
`components/ui/stat-card.tsx` with real numbers computed from the logged-in
user's actual trades. This is the milestone where the app becomes demo-able.

## Context (already exists)
- `app/(dashboard)/dashboard/page.tsx` currently renders `StatCard`
  components with hardcoded placeholder values — read this file first to
  see exactly what's there before changing it.
- `components/ui/stat-card.tsx` — reusable metric card component, check its
  existing props before assuming its interface.
- Modules 02 and 03 must be done first (need real `Trade` data to compute
  from).

## Requirements
1. A data-fetching layer (server action or query function, e.g.
   `lib/queries/dashboard.ts`) that computes, scoped to the logged-in user:
   - Total P&L (sum of `pnl` across closed trades)
   - Win rate (% of closed trades with `pnl > 0`)
   - Total number of trades (and open vs closed count)
   - Average win / average loss
2. Wire these into the existing `StatCard` components on the dashboard
   page — reuse the component, don't rebuild it, unless its props genuinely
   can't support real data.
3. Handle the zero-trades case gracefully (new user with no trades yet) —
   show "—" or "No data yet" rather than `NaN` or `0.00%` that implies a
   real (bad) track record.
4. All calculations must correctly handle `Decimal` types from Prisma
   (don't do naive JS float math that loses precision — convert
   deliberately and document the approach).

## Acceptance criteria
- Adding a trade via the Module 02 form and revisiting the dashboard shows
  updated real numbers, not the old placeholders.
- New user with zero trades sees a sensible empty/zero state, not broken
  math or a crash.
- Numbers match what you'd get by manually checking the trades in the DB.

## Constraints
- Don't add new stat cards or redesign the dashboard layout in this
  module — just make the existing cards real. Layout/new-widgets is a
  later polish task.
- Don't build charts here (equity curve etc.) — that's Module 05.

## When done
Update `PROGRESS.md`: check off Module 04 and note it as the "demo-able"
milestone reached.
