import { z } from "zod";

/**
 * Zod schema mirroring the `Trade` model in prisma/schema.prisma.
 * Required vs optional here matches required vs nullable in the schema.
 */

export const assetClassEnum = z.enum([
  "FOREX",
  "CRYPTO",
  "STOCK",
  "OPTIONS",
  "FUTURES",
]);

export const directionEnum = z.enum(["LONG", "SHORT"]);

// Mirrors the `TradeSetup` enum in prisma/schema.prisma. Kept separate
// from `notes` (freeform reasoning) — this is the repeatable pattern being
// traded, picked from a fixed list so it stays consistent/filterable.
export const tradeSetupEnum = z.enum([
  "BREAKOUT",
  "TREND_FOLLOWING",
  "REVERSAL",
  "SUPPORT_RESISTANCE",
  "GAP_UP_DOWN",
  "NEWS_EVENT",
  "RANGE_BOUND",
  "SCALP",
  "OPTION_BUYING",
  "OPTION_SELLING",
  "OTHER",
]);

// Mirror PreTradeMindset / InTradeMindset / TradeMistake in
// prisma/schema.prisma — the trade form's "Trade Psychology" presets.
export const preTradeMindsetEnum = z.enum([
  "CONFIDENT",
  "CALM",
  "ANXIOUS",
  "FOMO",
  "REVENGE",
  "BORED",
  "OVERCONFIDENT",
  "TIRED",
  "DISTRACTED",
]);

export const inTradeMindsetEnum = z.enum([
  "FOLLOWED_PLAN",
  "MOVED_STOP",
  "EXITED_EARLY",
  "EXITED_LATE",
  "ADDED_TO_LOSER",
  "HESITATED",
  "OVERSIZED",
  "STAYED_DISCIPLINED",
  "PANICKED",
  "DISTRACTED",
]);

export const tradeMistakeEnum = z.enum([
  "NONE",
  "NO_STOP_LOSS",
  "IGNORED_STOP",
  "OVERTRADED",
  "CHASED_PRICE",
  "AVERAGED_DOWN",
  "IGNORED_PLAN",
  "FOMO_ENTRY",
  "REVENGE_TRADE",
  "POOR_RR",
  "OTHER",
]);

/**
 * Options-specific extra fields, stored in Trade.metadata (Json).
 * Only relevant when assetClass === "OPTIONS".
 */
export const optionsMetadataSchema = z.object({
  strike: z.coerce.number().positive("Strike must be positive"),
  expiry: z.coerce.date(),
  optionType: z.enum(["CALL", "PUT"]),
});

export type OptionsMetadata = z.infer<typeof optionsMetadataSchema>;

// Base fields shared by create and update.
const baseTradeFields = {
  assetClass: assetClassEnum,
  symbol: z
    .string()
    .trim()
    .min(1, "Symbol is required")
    .max(20, "Symbol looks too long"),
  direction: directionEnum,
  entryPrice: z.coerce.number().positive("Entry price must be positive"),
  exitPrice: z.coerce.number().positive("Exit price must be positive").optional(),
  quantity: z.coerce.number().positive("Quantity must be positive"),
  entryTime: z.coerce.date(),
  exitTime: z.coerce.date().optional(),
  fees: z.coerce.number().min(0, "Fees can't be negative").default(0),
  stopLoss: z.coerce.number().positive().optional(),
  takeProfit: z.coerce.number().positive().optional(),
  notes: z.string().max(5000, "Notes are too long").optional(),
  // Per-trade psychology — distinct from `notes` (execution reasoning) and
  // from the daily PsychologyEntry journal (per-day, not per-trade).
  // Before/During/Mistake are fixed presets (see lib/constants/trade-psychology.ts);
  // psychologyNotes is the freeform overflow for anything they don't cover.
  preTradeMindset: preTradeMindsetEnum.optional().nullable(),
  inTradeMindset: inTradeMindsetEnum.optional().nullable(),
  primaryMistake: tradeMistakeEnum.optional().nullable(),
  psychologyNotes: z.string().max(2000, "Too long").optional(),
  setup: tradeSetupEnum.optional().nullable(),
  strategyId: z.string().uuid().optional().nullable(),
  // Tag ids assigned to this trade (Module 08). Ownership of each id is
  // re-checked server-side in actions.ts before any TradeTag row is
  // written — never trust these ids just because they parsed as UUIDs.
  tagIds: z.array(z.string().uuid()).optional().default([]),
  // Only populated for asset classes that need extra fields (e.g. OPTIONS).
  // Kept as a loose object here; refined per-assetClass below.
  metadata: z.record(z.any()).optional().nullable(),
};

export const tradeFormSchema = z
  .object(baseTradeFields)
  .refine(
    // Only compare when BOTH dates parsed successfully. Without this guard,
    // an invalid/missing entryTime makes `data.entryTime` undefined, and
    // `data.exitTime >= undefined` evaluates to false — which wrongly
    // surfaces THIS message on exitTime instead of the real problem
    // (a missing/invalid Entry Time, which Zod already reports separately).
    (data) => !data.exitTime || !data.entryTime || data.exitTime >= data.entryTime,
    { message: "Exit time can't be before entry time", path: ["exitTime"] }
  )
  .refine(
    (data) => (data.exitPrice == null) === (data.exitTime == null),
    {
      message: "Exit price and exit time must be provided together",
      path: ["exitTime"],
    }
  )
  .refine(
    (data) => {
      if (data.assetClass !== "OPTIONS") return true;
      return optionsMetadataSchema.safeParse(data.metadata).success;
    },
    { message: "Strike, expiry, and option type are required for options trades", path: ["metadata"] }
  );

export type TradeFormInput = z.infer<typeof tradeFormSchema>;

// Update needs the trade id in addition to the editable fields.
export const updateTradeSchema = tradeFormSchema.and(
  z.object({ id: z.string().uuid() })
);

// --- Trade List (Module 03) ---------------------------------------------

export const tradeSortField = z.enum(["entryTime", "pnl"]);
export const tradeSortOrder = z.enum(["asc", "desc"]);

export const tradeFilterSchema = z.object({
  assetClass: assetClassEnum.optional(),
  direction: directionEnum.optional(),
  status: z.enum(["OPEN", "CLOSED"]).optional(),
  symbol: z.string().trim().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  sortBy: tradeSortField.default("entryTime"),
  sortOrder: tradeSortOrder.default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export type TradeFilterInput = z.infer<typeof tradeFilterSchema>;
