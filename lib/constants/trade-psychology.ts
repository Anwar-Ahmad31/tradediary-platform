/**
 * Preset options for the trade form's "Trade Psychology" section — same
 * pattern as trade-setups.ts: a fixed dropdown instead of freeform text,
 * so mindset/mistake are actually aggregable later (e.g. "which mindset
 * shows up most in my losing trades"), not just diary text.
 *
 * Keep these in sync with the PreTradeMindset / InTradeMindset /
 * TradeMistake enums in prisma/schema.prisma.
 */

export const PRE_TRADE_MINDSET_OPTIONS = [
  { value: "CONFIDENT", label: "Confident — clear setup, sized right" },
  { value: "CALM", label: "Calm / Neutral" },
  { value: "ANXIOUS", label: "Anxious / Nervous" },
  { value: "FOMO", label: "FOMO — afraid of missing the move" },
  { value: "REVENGE", label: "Revenge trading after a loss" },
  { value: "BORED", label: "Bored / Impulsive" },
  { value: "OVERCONFIDENT", label: "Overconfident after a win streak" },
  { value: "TIRED", label: "Tired / Low energy" },
  { value: "DISTRACTED", label: "Distracted / not fully focused" },
] as const;

export const IN_TRADE_MINDSET_OPTIONS = [
  { value: "FOLLOWED_PLAN", label: "Followed my plan exactly" },
  { value: "MOVED_STOP", label: "Moved my stop loss" },
  { value: "EXITED_EARLY", label: "Exited too early (fear)" },
  { value: "EXITED_LATE", label: "Exited too late (hope)" },
  { value: "ADDED_TO_LOSER", label: "Added to a losing position" },
  { value: "HESITATED", label: "Hesitated on entry/exit" },
  { value: "OVERSIZED", label: "Position was oversized" },
  { value: "STAYED_DISCIPLINED", label: "Stayed disciplined throughout" },
  { value: "PANICKED", label: "Panicked mid-trade" },
  { value: "DISTRACTED", label: "Got distracted while in the trade" },
] as const;

export const MISTAKE_OPTIONS = [
  { value: "NONE", label: "No mistake — clean execution" },
  { value: "NO_STOP_LOSS", label: "No stop loss set" },
  { value: "IGNORED_STOP", label: "Ignored my own stop loss" },
  { value: "OVERTRADED", label: "Overtraded — too many trades" },
  { value: "CHASED_PRICE", label: "Chased price / late entry" },
  { value: "AVERAGED_DOWN", label: "Averaged down on a loser" },
  { value: "IGNORED_PLAN", label: "Ignored my trading plan/setup" },
  { value: "FOMO_ENTRY", label: "FOMO entry" },
  { value: "REVENGE_TRADE", label: "Revenge trade" },
  { value: "POOR_RR", label: "Poor risk/reward ratio" },
  { value: "OTHER", label: "Other (see notes below)" },
] as const;

export type PreTradeMindsetValue = (typeof PRE_TRADE_MINDSET_OPTIONS)[number]["value"];
export type InTradeMindsetValue = (typeof IN_TRADE_MINDSET_OPTIONS)[number]["value"];
export type TradeMistakeValue = (typeof MISTAKE_OPTIONS)[number]["value"];

export function preTradeMindsetLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return PRE_TRADE_MINDSET_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function inTradeMindsetLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return IN_TRADE_MINDSET_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function mistakeLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return MISTAKE_OPTIONS.find((o) => o.value === value)?.label ?? value;
}
