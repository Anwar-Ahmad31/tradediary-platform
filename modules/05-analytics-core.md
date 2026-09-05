# Module 05 — Analytics Core

## Goal
A dedicated Analytics page with the core performance metrics that make a
trading journal feel professional: equity curve, profit factor, expectancy,
drawdown.

## Context (already exists)
- Module 04's dashboard query logic (`lib/queries/dashboard.ts` or wherever
  it landed) already computes basic totals/win-rate — reuse or extend that
  logic rather than duplicating it.
- Recharts is already a dependency — use it for charts, don't add a new
  charting library.
- `Trade` model has `pnl`, `entryTime`, `exitTime`, `fees` — everything
  needed for these calcs is already in the schema.

## Requirements
1. `app/(dashboard)/analytics/page.tsx` — new page, add a nav entry in
   `components/layout/sidebar.tsx`.
2. Equity curve chart: cumulative `pnl` over time (closed trades, ordered
   by `exitTime`), Recharts line chart.
3. Core stat cards (reuse `components/ui/stat-card.tsx`):
   - Profit factor (gross profit / gross loss)
   - Expectancy per trade
   - Max drawdown (largest peak-to-trough decline in the equity curve)
   - Average R-multiple if `stopLoss` is set on trades (skip trades without
     a stop rather than crashing)
4. All metrics scoped to the logged-in user, and computed server-side (data
   fetch on the server, chart rendering on the client).
5. A date-range filter for the whole analytics page (e.g. last 30/90 days,
   all time).

## Acceptance criteria
- Equity curve accurately reflects cumulative pnl of closed trades in
  chronological order.
- Profit factor, expectancy, and drawdown match manual calculation against
  a small sample of test trades.
- Page handles a user with very few or zero closed trades without
  crashing (show empty/placeholder state).

## Constraints
- Don't build the breakdown-by-symbol/strategy/tag views here — that's
  Module 06.
- Don't restyle the sidebar beyond adding the new nav link.

## When done
Update `PROGRESS.md`: check off Module 05.
