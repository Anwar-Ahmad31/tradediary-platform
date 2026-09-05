import { prisma } from "@/lib/prisma";
import { rangeToCutoff, type AnalyticsDateRange } from "@/lib/queries/analytics";

// ---------------------------------------------------------------------------
// Symbol breakdown
// ---------------------------------------------------------------------------

export interface SymbolBreakdown {
  symbol: string;
  pnl: number;
  tradeCount: number;
  winRate: number;
}

export async function getSymbolBreakdown(
  userId: string,
  range: AnalyticsDateRange
): Promise<SymbolBreakdown[]> {
  const cutoff = rangeToCutoff(range);
  const dateFilter = cutoff ? { exitTime: { gte: cutoff } } : {};

  // Two DB-side groupBys (totals, then wins) merged in JS - Prisma's
  // groupBy can't express "count where pnl > 0" as a second aggregate in
  // the same call, so this is the DB-aggregated equivalent of a
  // conditional COUNT. Neither call loads individual trade rows.
  const [totals, wins] = await Promise.all([
    prisma.trade.groupBy({
      by: ["symbol"],
      where: { userId, status: "CLOSED", ...dateFilter },
      _sum: { pnl: true },
      _count: { _all: true },
    }),
    prisma.trade.groupBy({
      by: ["symbol"],
      where: { userId, status: "CLOSED", pnl: { gt: 0 }, ...dateFilter },
      _count: { _all: true },
    }),
  ]);

  const winCountBySymbol = new Map(wins.map((w) => [w.symbol, w._count._all]));

  return totals
    .map((t) => ({
      symbol: t.symbol,
      pnl: Number(t._sum.pnl ?? 0),
      tradeCount: t._count._all,
      winRate: Number(
        (((winCountBySymbol.get(t.symbol) ?? 0) / t._count._all) * 100).toFixed(1)
      ),
    }))
    .sort((a, b) => b.pnl - a.pnl);
}

// ---------------------------------------------------------------------------
// Strategy breakdown
// ---------------------------------------------------------------------------

export interface StrategyBreakdown {
  strategyId: string | null;
  strategyName: string;
  pnl: number;
  tradeCount: number;
  winRate: number;
}

export async function getStrategyBreakdown(
  userId: string,
  range: AnalyticsDateRange
): Promise<StrategyBreakdown[]> {
  const cutoff = rangeToCutoff(range);
  const dateFilter = cutoff ? { exitTime: { gte: cutoff } } : {};

  const [totals, wins] = await Promise.all([
    prisma.trade.groupBy({
      by: ["strategyId"],
      where: { userId, status: "CLOSED", ...dateFilter },
      _sum: { pnl: true },
      _count: { _all: true },
    }),
    prisma.trade.groupBy({
      by: ["strategyId"],
      where: { userId, status: "CLOSED", pnl: { gt: 0 }, ...dateFilter },
      _count: { _all: true },
    }),
  ]);

  const strategyIds = totals.map((t) => t.strategyId).filter((id): id is string => id !== null);

  const strategies = strategyIds.length
    ? await prisma.strategy.findMany({
        where: { id: { in: strategyIds } },
        select: { id: true, name: true },
      })
    : [];
  const nameById = new Map(strategies.map((s) => [s.id, s.name]));
  const winCountByStrategy = new Map(
    wins.map((w) => [w.strategyId, w._count._all])
  );

  return totals
    .map((t) => ({
      strategyId: t.strategyId,
      // Trades logged before a Strategy/Setup was picked, or with no
      // strategy at all, are grouped under "No Strategy" rather than
      // dropped.
      strategyName: t.strategyId
        ? nameById.get(t.strategyId) ?? "Deleted Strategy"
        : "No Strategy",
      pnl: Number(t._sum.pnl ?? 0),
      tradeCount: t._count._all,
      winRate: Number(
        (((winCountByStrategy.get(t.strategyId) ?? 0) / t._count._all) * 100).toFixed(1)
      ),
    }))
    .sort((a, b) => b.pnl - a.pnl);
}

// ---------------------------------------------------------------------------
// Tag breakdown
// ---------------------------------------------------------------------------

export interface TagBreakdown {
  tagId: string;
  tagName: string;
  tagColor: string;
  /** MISTAKE | LESSON | EMOTION | CUSTOM — added for Module 08's psychology
   * summary, which filters this same breakdown down to MISTAKE/EMOTION
   * tags rather than running a second query. */
  tagType: string;
  pnl: number;
  tradeCount: number;
  winRate: number;
}

/**
 * Tags are a many-to-many relation (Trade <-> TradeTag <-> Tag), which
 * Prisma's `groupBy` can't aggregate across directly (no join support in
 * groupBy). Rather than reach for raw SQL, we fetch only the narrow slice
 * actually needed - each (tag, trade.pnl) pair for this user's closed
 * trades in range, not full trade rows - and group in JS. This is a
 * deliberate, documented exception to the "aggregate in the DB" rule for
 * the other breakdowns, justified by Prisma's API not supporting it.
 *
 * A trade with multiple tags is counted once per tag it has (so a single
 * trade can contribute to more than one tag's totals) - documented per
 * the Module 06 brief's requirement to decide and state this explicitly.
 */
export async function getTagBreakdown(
  userId: string,
  range: AnalyticsDateRange
): Promise<TagBreakdown[]> {
  const cutoff = rangeToCutoff(range);

  const tradeTags = await prisma.tradeTag.findMany({
    where: {
      trade: {
        userId,
        status: "CLOSED",
        ...(cutoff ? { exitTime: { gte: cutoff } } : {}),
      },
    },
    select: {
      tag: { select: { id: true, name: true, color: true, type: true } },
      trade: { select: { pnl: true } },
    },
  });

  const byTag = new Map<
    string,
    {
      tagName: string;
      tagColor: string;
      tagType: string;
      pnl: number;
      tradeCount: number;
      wins: number;
    }
  >();

  for (const tt of tradeTags) {
    const pnl = tt.trade.pnl != null ? Number(tt.trade.pnl) : 0;
    const entry = byTag.get(tt.tag.id) ?? {
      tagName: tt.tag.name,
      tagColor: tt.tag.color,
      tagType: tt.tag.type,
      pnl: 0,
      tradeCount: 0,
      wins: 0,
    };
    entry.pnl += pnl;
    entry.tradeCount += 1;
    if (pnl > 0) entry.wins += 1;
    byTag.set(tt.tag.id, entry);
  }

  return [...byTag.entries()]
    .map(([tagId, v]) => ({
      tagId,
      tagName: v.tagName,
      tagColor: v.tagColor,
      tagType: v.tagType,
      pnl: Number(v.pnl.toFixed(2)),
      tradeCount: v.tradeCount,
      winRate: Number(((v.wins / v.tradeCount) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.pnl - a.pnl);
}

// ---------------------------------------------------------------------------
// Day-of-week / hour-of-day breakdown
// ---------------------------------------------------------------------------

export interface DayOfWeekBreakdown {
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  dayLabel: string;
  pnl: number;
  tradeCount: number;
}

export interface HourOfDayBreakdown {
  hour: number; // 0-23
  pnl: number;
  tradeCount: number;
}

export interface TimingBreakdown {
  byDayOfWeek: DayOfWeekBreakdown[];
  byHourOfDay: HourOfDayBreakdown[];
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * Day-of-week and hour-of-day aren't fields Prisma can `groupBy` on
 * directly (they're derived from `entryTime`, not stored columns), so -
 * same reasoning as the equity curve in lib/queries/analytics.ts - we
 * fetch a slim (`entryTime`, `pnl`) projection for closed trades in range
 * and bucket in a single JS pass, rather than two separate queries or raw
 * SQL EXTRACT().
 *
 * Buckets are based on entryTime (when the trade was taken); the
 * date-range filter itself still uses exitTime, consistent with every
 * other breakdown and the Module 05 core stats, so totals here match
 * theirs for the same range.
 */
export async function getTimingBreakdown(
  userId: string,
  range: AnalyticsDateRange
): Promise<TimingBreakdown> {
  const cutoff = rangeToCutoff(range);

  const trades = await prisma.trade.findMany({
    where: {
      userId,
      status: "CLOSED",
      ...(cutoff ? { exitTime: { gte: cutoff } } : {}),
    },
    select: { entryTime: true, pnl: true },
  });

  const dayBuckets = Array.from({ length: 7 }, () => ({ pnl: 0, tradeCount: 0 }));
  const hourBuckets = Array.from({ length: 24 }, () => ({ pnl: 0, tradeCount: 0 }));

  for (const t of trades) {
    const pnl = t.pnl != null ? Number(t.pnl) : 0;
    const day = t.entryTime.getDay();
    const hour = t.entryTime.getHours();

    dayBuckets[day].pnl += pnl;
    dayBuckets[day].tradeCount += 1;
    hourBuckets[hour].pnl += pnl;
    hourBuckets[hour].tradeCount += 1;
  }

  return {
    byDayOfWeek: dayBuckets.map((b, i) => ({
      dayOfWeek: i,
      dayLabel: DAY_LABELS[i],
      pnl: Number(b.pnl.toFixed(2)),
      tradeCount: b.tradeCount,
    })),
    byHourOfDay: hourBuckets.map((b, i) => ({
      hour: i,
      pnl: Number(b.pnl.toFixed(2)),
      tradeCount: b.tradeCount,
    })),
  };
}

// ---------------------------------------------------------------------------
// Calendar heatmap
// ---------------------------------------------------------------------------

export interface HeatmapDay {
  date: string; // "YYYY-MM-DD"
  pnl: number;
  tradeCount: number;
}

/**
 * One entry per day that had at least one closed trade, keyed by the day
 * the trade was closed (`exitTime`) since that's when the pnl was
 * realized - consistent with the equity curve. Days with no trades simply
 * don't appear here; the UI renders those as neutral, not red or green.
 */
export async function getCalendarHeatmap(
  userId: string,
  range: AnalyticsDateRange
): Promise<HeatmapDay[]> {
  const cutoff = rangeToCutoff(range);

  const trades = await prisma.trade.findMany({
    where: {
      userId,
      status: "CLOSED",
      ...(cutoff ? { exitTime: { gte: cutoff } } : {}),
    },
    select: { exitTime: true, pnl: true },
  });

  const byDay = new Map<string, { pnl: number; tradeCount: number }>();

  for (const t of trades) {
    const day = t.exitTime!.toISOString().slice(0, 10);
    const pnl = t.pnl != null ? Number(t.pnl) : 0;
    const entry = byDay.get(day) ?? { pnl: 0, tradeCount: 0 };
    entry.pnl += pnl;
    entry.tradeCount += 1;
    byDay.set(day, entry);
  }

  return [...byDay.entries()]
    .map(([date, v]) => ({
      date,
      pnl: Number(v.pnl.toFixed(2)),
      tradeCount: v.tradeCount,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
