import { Decimal } from "@prisma/client/runtime/library";

type PnlInput = {
  direction: "LONG" | "SHORT";
  entryPrice: number | Decimal;
  exitPrice: number | Decimal | null | undefined;
  quantity: number | Decimal;
  fees: number | Decimal;
};

/**
 * Direction-aware P&L calculation.
 * LONG:  (exit - entry) * quantity - fees
 * SHORT: (entry - exit) * quantity - fees
 * Returns null if the trade isn't closed yet (no exitPrice).
 */
export function calculatePnl({
  direction,
  entryPrice,
  exitPrice,
  quantity,
  fees,
}: PnlInput): number | null {
  if (exitPrice == null) return null;

  const entry = Number(entryPrice);
  const exit = Number(exitPrice);
  const qty = Number(quantity);
  const feeAmount = Number(fees ?? 0);

  const gross =
    direction === "LONG" ? (exit - entry) * qty : (entry - exit) * qty;

  return Number((gross - feeAmount).toFixed(2));
}

/**
 * A trade is CLOSED once both exitPrice and exitTime are present,
 * otherwise it stays OPEN.
 */
export function deriveTradeStatus(
  exitPrice: number | null | undefined,
  exitTime: Date | null | undefined
): "OPEN" | "CLOSED" {
  return exitPrice != null && exitTime != null ? "CLOSED" : "OPEN";
}
