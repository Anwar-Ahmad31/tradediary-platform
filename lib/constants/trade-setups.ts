/**
 * Common, pre-set trade setups. Shown as a dropdown on the trade form,
 * separate from the freeform `notes` field — `notes` stays for the
 * specific reasoning/context of one trade, `setup` is the repeatable
 * pattern being traded (useful later for "win rate by setup" style
 * breakdowns once analytics modules land).
 *
 * Keep this list in sync with the `TradeSetup` enum in
 * prisma/schema.prisma.
 */
export const SETUP_OPTIONS = [
  { value: "BREAKOUT", label: "Breakout" },
  { value: "TREND_FOLLOWING", label: "Trend Following" },
  { value: "REVERSAL", label: "Reversal" },
  { value: "SUPPORT_RESISTANCE", label: "Support / Resistance" },
  { value: "GAP_UP_DOWN", label: "Gap Up / Gap Down" },
  { value: "NEWS_EVENT", label: "News / Event Based" },
  { value: "RANGE_BOUND", label: "Range Bound" },
  { value: "SCALP", label: "Scalp" },
  { value: "OPTION_BUYING", label: "Option Buying" },
  { value: "OPTION_SELLING", label: "Option Selling" },
  { value: "OTHER", label: "Other" },
] as const;

export type TradeSetupValue = (typeof SETUP_OPTIONS)[number]["value"];

/** Human-readable label for a stored setup value (e.g. for badges). */
export function setupLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return SETUP_OPTIONS.find((o) => o.value === value)?.label ?? value;
}
