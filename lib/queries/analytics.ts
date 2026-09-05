import { prisma } from "@/lib/prisma";

export type AnalyticsDateRange = "30d" | "90d" | "all";

export interface EquityPoint {
  date: string; // ISO, this trade's exitTime
  cumulativePnl: number;
  tradePnl: number;
}

export interface AnalyticsStats {
  /** Gross profit / gross loss. null = no closed trades. */
  profitFactor: number | null;
  /** Whether profitFactor is unbounded (no losing trades at all, but some wins). */
  profitFactorIsInfinite: boolean;
  /** Expected pnl per trade: (winRate * avgWin) - (lossRate * avgLoss). */
  expectancy: number | null;
  /** Largest peak-to-trough decline in the equity curve, as a positive number. */
  maxDrawdown: number | null;
  /** Average R-multiple across closed trades that had a stopLoss set. null = none had a stop. */
  avgRMultiple: number | null;
  closedTradeCount: number;
  /** How many of those closed trades had a stopLoss set (used for the R-multiple average). */
  rMultipleTradeCount: number;
}

export interface AnalyticsResult {
  equityCurve: EquityPoint[];
  stats: AnalyticsStats;
}

export function rangeToCutoff(range: AnalyticsDateRange): Date | null {
  if (range === "all") return null;
  const days = range === "30d" ? 30 : 90;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return cutoff;
}

/**
 * Core analytics for one user: equity curve + profit factor / expectancy /
 * max drawdown / average R-multiple.
 *
 * Decimal handling: individual trade pnl/entryPrice/stopLoss/quantity values
 * come out of Postgres as Prisma Decimals. Max drawdown and the equity
 * curve are inherently sequential (each point depends on the running total
 * up to that point in time), so - unlike the simple sums in
 * lib/queries/dashboard.ts - they can't be pushed down into a single SQL
 * aggregate. We fetch each closed trade's pnl once and walk the list
 * exactly one time, converting each Decimal to a Number only at that single
 * point (never re-deriving it), which keeps rounding error from
 * accumulating across the walk.
 */
export async function getAnalytics(
  userId: string,
  range: AnalyticsDateRange = "all"
): Promise<AnalyticsResult> {
  const cutoff = rangeToCutoff(range);

  const closedTrades = await prisma.trade.findMany({
    where: {
      userId,
      status: "CLOSED",
      ...(cutoff ? { exitTime: { gte: cutoff } } : {}),
    },
    orderBy: { exitTime: "asc" },
    select: {
      pnl: true,
      exitTime: true,
      entryPrice: true,
      stopLoss: true,
      quantity: true,
    },
  });

  let cumulative = 0;
  let peak = 0;
  let maxDrawdown = 0;
  const equityCurve: EquityPoint[] = [];

  let grossProfit = 0;
  let grossLoss = 0; // stored as a positive magnitude
  let winCount = 0;
  let lossCount = 0;
  let winSum = 0;
  let lossSum = 0; // positive magnitude

  let rMultipleSum = 0;
  let rMultipleCount = 0;

  for (const t of closedTrades) {
    const pnl = t.pnl != null ? Number(t.pnl) : 0;
    cumulative += pnl;
    peak = Math.max(peak, cumulative);
    maxDrawdown = Math.max(maxDrawdown, peak - cumulative);

    equityCurve.push({
      date: t.exitTime!.toISOString(),
      cumulativePnl: Number(cumulative.toFixed(2)),
      tradePnl: Number(pnl.toFixed(2)),
    });

    if (pnl > 0) {
      grossProfit += pnl;
      winCount += 1;
      winSum += pnl;
    } else if (pnl < 0) {
      grossLoss += Math.abs(pnl);
      lossCount += 1;
      lossSum += Math.abs(pnl);
    }

    // R-multiple: pnl expressed as a multiple of the initial dollar risk
    // (|entry - stop| * quantity). Trades without a stop are skipped
    // entirely rather than guessed at, per Module 05 spec.
    if (t.stopLoss != null) {
      const riskPerUnit = Math.abs(Number(t.entryPrice) - Number(t.stopLoss));
      if (riskPerUnit > 0) {
        const riskAmount = riskPerUnit * Number(t.quantity);
        rMultipleSum += pnl / riskAmount;
        rMultipleCount += 1;
      }
    }
  }

  const closedCount = closedTrades.length;
  const winRate = closedCount > 0 ? winCount / closedCount : 0;
  const lossRate = closedCount > 0 ? lossCount / closedCount : 0;
  const avgWin = winCount > 0 ? winSum / winCount : 0;
  const avgLoss = lossCount > 0 ? lossSum / lossCount : 0;

  const profitFactorIsInfinite = closedCount > 0 && grossLoss === 0 && grossProfit > 0;
  const profitFactor =
    closedCount === 0
      ? null
      : grossLoss === 0
      ? null // infinite case - see profitFactorIsInfinite, displayed as "∞" not a number
      : Number((grossProfit / grossLoss).toFixed(2));

  const expectancy =
    closedCount === 0 ? null : Number((winRate * avgWin - lossRate * avgLoss).toFixed(2));

  const avgRMultiple =
    rMultipleCount > 0 ? Number((rMultipleSum / rMultipleCount).toFixed(2)) : null;

  return {
    equityCurve,
    stats: {
      profitFactor,
      profitFactorIsInfinite,
      expectancy,
      maxDrawdown: closedCount > 0 ? Number(maxDrawdown.toFixed(2)) : null,
      avgRMultiple,
      closedTradeCount: closedCount,
      rMultipleTradeCount: rMultipleCount,
    },
  };
}
