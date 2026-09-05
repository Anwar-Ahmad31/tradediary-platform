import { z } from "zod";
import { tradeFormSchema } from "./trade";
import type { CsvRowObject } from "@/lib/csv-parser";

/**
 * Module 10 (CSV Import) - v1 documented column format ("generic-csv-v1").
 * Other broker-specific formats (MT4/MT5, Zerodha, TradingView, etc.) are
 * future work - see PROGRESS.md - one clean, documented format is enough
 * for this module per the brief.
 *
 * assetClass/direction must match the Trade enums exactly (case-insensitive
 * - normalized to uppercase below). entryTime/exitTime accept either
 * "YYYY-MM-DD HH:mm" (space) or "YYYY-MM-DDTHH:mm" (ISO-ish), both 24-hour.
 */
export const CSV_REQUIRED_COLUMNS = [
  "symbol",
  "assetClass",
  "direction",
  "entryPrice",
  "quantity",
  "entryTime",
] as const;

export const CSV_OPTIONAL_COLUMNS = [
  "exitPrice",
  "exitTime",
  "fees",
  "stopLoss",
  "takeProfit",
  "notes",
] as const;

export const CSV_ALL_COLUMNS = [...CSV_REQUIRED_COLUMNS, ...CSV_OPTIONAL_COLUMNS];

export const CSV_SAMPLE = `symbol,assetClass,direction,entryPrice,exitPrice,quantity,entryTime,exitTime,fees,stopLoss,takeProfit,notes
AAPL,STOCK,LONG,150.25,155.50,10,2026-07-01 09:30,2026-07-01 15:45,1.50,148.00,160.00,"Breakout above resistance"
EURUSD,FOREX,SHORT,1.0850,1.0820,10000,2026-07-02 08:00,2026-07-02 10:30,0,1.0870,1.0800,
BTCUSD,CRYPTO,LONG,42000,,0.25,2026-07-03 22:15,,0,40500,,"Still open"
`;

/** "YYYY-MM-DD HH:mm" (space-separated, 24hr) -> ISO-ish "YYYY-MM-DDTHH:mm" that z.coerce.date() parses reliably. */
function normalizeDateTime(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.includes("T") ? trimmed : trimmed.replace(" ", "T");
}

export type CsvRowValidationResult =
  | { success: true; data: z.infer<typeof tradeFormSchema> }
  | { success: false; errors: string[] };

/**
 * Maps one parsed CSV row (all strings) into the same shape/validation
 * `createTrade` already uses - Module 02's `tradeFormSchema`, reused as-is
 * per the Module 10 brief rather than a separate parallel validator.
 * Psychology-preset fields (preTradeMindset, primaryMistake, tagIds, etc.)
 * are all optional on that schema, so a CSV row that doesn't set them
 * still validates cleanly - CSV import stays scoped to the core trade
 * fields, matching what a broker export actually contains.
 */
export function validateCsvRow(row: CsvRowObject): CsvRowValidationResult {
  const missing = CSV_REQUIRED_COLUMNS.filter((c) => !row[c]?.trim());
  if (missing.length > 0) {
    return { success: false, errors: [`Missing required column(s): ${missing.join(", ")}`] };
  }

  const input = {
    assetClass: row.assetClass?.trim().toUpperCase(),
    symbol: row.symbol?.trim(),
    direction: row.direction?.trim().toUpperCase(),
    entryPrice: row.entryPrice,
    exitPrice: row.exitPrice?.trim() || undefined,
    quantity: row.quantity,
    entryTime: normalizeDateTime(row.entryTime ?? ""),
    exitTime: row.exitTime?.trim() ? normalizeDateTime(row.exitTime) : undefined,
    fees: row.fees?.trim() || 0,
    stopLoss: row.stopLoss?.trim() || undefined,
    takeProfit: row.takeProfit?.trim() || undefined,
    notes: row.notes?.trim() || undefined,
    tagIds: [] as string[],
  };

  const parsed = tradeFormSchema.safeParse(input);
  if (!parsed.success) {
    const messages = Object.entries(parsed.error.flatten().fieldErrors).map(
      ([field, msgs]) => `${field}: ${msgs?.[0] ?? "invalid"}`
    );
    return { success: false, errors: messages.length ? messages : ["Invalid row"] };
  }

  return { success: true, data: parsed.data };
}
