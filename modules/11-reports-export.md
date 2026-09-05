# Module 11 — Reports Export

## Goal
Let users export their trade history and performance summary as CSV and
PDF — a standard expectation for a "premium" journal product.

## Context (already exists)
- Module 03's trade list query logic and Module 05/06's analytics queries
  — reuse these instead of re-querying the DB from scratch.
- No PDF library is in `package.json` yet — pick a reasonable, well-
  maintained one (note the addition in `PROGRESS.md`).

## Requirements
1. CSV export: "Export" button on the trade list page (Module 03),
   respecting whatever filters/date-range are currently applied. Should
   stream/generate server-side, not just dump client-side JSON to CSV
   naively (handle proper CSV escaping).
2. PDF export: a formatted performance report (date range, core stats from
   Module 05, key charts as static images if feasible, or clean tables if
   chart-to-PDF is out of scope for this pass — note which approach was
   taken).
3. Both exports scoped strictly to the logged-in user's own data.
4. Reasonable file naming (e.g. `tradediary-export-2026-07-16.csv`).

## Acceptance criteria
- CSV export opens correctly in Excel/Google Sheets with correct columns
  and no broken escaping on fields containing commas/quotes.
- PDF export is a legible, correctly branded report a user could actually
  show someone (e.g. a prop-firm evaluator).
- Exports respect the active filters, not always "all trades ever."

## Constraints
- Don't build a scheduling/emailing system for reports — on-demand export
  only, for now.

## When done
Update `PROGRESS.md`: check off Module 11, note which PDF library was
added and why.
