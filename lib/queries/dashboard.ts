import { prisma } from "@/lib/prisma";

export interface DashboardStats {
  /** Sum of pnl across CLOSED trades. null = no closed trades yet. */
  totalPnl: number | null;
  /** % of CLOSED trades with pnl > 0, 0-100. null = no closed trades yet. */
  winRate: number | null;
  totalTrades: number;
  openTrades: number;
  closedTrades: number;
  /** Average pnl across winning (pnl > 0) trades. null = no wins yet. */
  avgWin: number | null;
  /**
   * Average pnl across losing (pnl < 0) trades, returned as a positive
   * magnitude (easier to use directly in a "risk:reward" ratio).
   * null = no losses yet.
   */
  avgLoss: number | null;
}

/**
 * Computes dashboard stats for one user, scoped by userId, straight from
 * the DB (Prisma aggregate/count), not by loading every trade into JS.
 *
 * Decimal handling: `Trade.pnl` is a Prisma `Decimal` (`NUMERIC(18,2)` in
 * Postgres). We let Prisma/Postgres do the summing and averaging
 * server-side (`_sum`, `_avg`) so precision is preserved across many rows,
 * and only call `Number(...)` once at the very end, purely for display —
 * never mid-calculation. This avoids the classic bug of doing
 * `trades.reduce((a, t) => a + Number(t.pnl), 0)` in JS, which silently
 * accumulates floating-point rounding error as the trade count grows.
 */
export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const [totalTrades, openTrades, closedAgg, winAgg, lossAgg] = await Promise.all([
    prisma.trade.count({ where: { userId } }),
    prisma.trade.count({ where: { userId, status: "OPEN" } }),
    prisma.trade.aggregate({
      where: { userId, status: "CLOSED" },
      _sum: { pnl: true },
      _count: { _all: true },
    }),
    prisma.trade.aggregate({
      where: { userId, status: "CLOSED", pnl: { gt: 0 } },
      _avg: { pnl: true },
      _count: { _all: true },
    }),
    prisma.trade.aggregate({
      where: { userId, status: "CLOSED", pnl: { lt: 0 } },
      _avg: { pnl: true },
      _count: { _all: true },
    }),
  ]);

  const closedCount = closedAgg._count._all;
  const winCount = winAgg._count._all;
  const lossCount = lossAgg._count._all;

  return {
    totalPnl: closedCount > 0 ? Number(closedAgg._sum.pnl ?? 0) : null,
    winRate:
      closedCount > 0 ? Number(((winCount / closedCount) * 100).toFixed(1)) : null,
    totalTrades,
    openTrades,
    closedTrades: closedCount,
    avgWin: winCount > 0 ? Number(winAgg._avg.pnl ?? 0) : null,
    avgLoss: lossCount > 0 ? Math.abs(Number(lossAgg._avg.pnl ?? 0)) : null,
  };
}
