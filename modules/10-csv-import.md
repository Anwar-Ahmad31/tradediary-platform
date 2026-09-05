# Module 10 — CSV Import

## Goal
Let users bulk-import trades from a broker CSV export instead of manual
entry one at a time.

## Context (already exists)
- `prisma/schema.prisma` → `ImportBatch` model already exists:
  `fileName`, `brokerFormat`, `totalRows`, `successCount`, `failedCount`,
  `status` (enum `ImportStatus`: PROCESSING, COMPLETED, FAILED), linked to
  `Trade` (each imported `Trade` can reference `importBatchId`).
- `Trade.source` enum already distinguishes `MANUAL` vs `IMPORTED`.
- Module 02's Zod validation schema for a `Trade` — reuse it to validate
  each parsed row before insert.

## Requirements
1. Upload UI: `app/(dashboard)/trades/import/page.tsx` — file picker for
   CSV, broker-format selector (start with one well-documented format,
   e.g. generic CSV with a documented column mapping — note in the code
   which broker formats are supported vs planned).
2. CSV parsing (pick a lightweight approach — a small parser is fine,
   don't add a heavy new dependency without noting it in `PROGRESS.md`).
3. Server-side import flow:
   - Create an `ImportBatch` row (status PROCESSING).
   - Parse and validate each row with the Module 02 Zod schema.
   - Insert valid rows as `Trade` records with `source: IMPORTED` and the
     `importBatchId` set.
   - Track `successCount`/`failedCount`, update `status` to COMPLETED or
     FAILED when done.
4. Results screen: show how many rows succeeded/failed, and list specific
   errors for failed rows (e.g. "Row 14: invalid date format") so the user
   can fix and re-upload.
5. Duplicate protection: skip or flag rows that look like exact duplicates
   of existing trades (same symbol + entryTime + quantity) rather than
   silently double-importing.

## Acceptance criteria
- A valid sample CSV imports correctly, creating real `Trade` rows with
  `source: IMPORTED` and a linked `ImportBatch`.
- A CSV with some bad rows partially succeeds and clearly reports which
  rows failed and why.
- Re-uploading the same file doesn't silently duplicate all trades.

## Constraints
- Don't change `ImportBatch` or `Trade` schema.
- Don't try to support every broker format in this module — one clean,
  documented format is enough; note others as future work in
  `PROGRESS.md`.

## When done
Update `PROGRESS.md`: check off Module 10, list which broker/CSV format
was implemented.
