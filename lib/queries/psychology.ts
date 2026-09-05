import { prisma } from "@/lib/prisma";
import { rangeToCutoff, type AnalyticsDateRange } from "@/lib/queries/analytics";
import { getCalendarHeatmap } from "@/lib/queries/analytics-breakdowns";

// ---------------------------------------------------------------------------
// Daily journal entries
// ---------------------------------------------------------------------------

export interface PsychologyEntry {
  id: string;
  date: string; // "YYYY-MM-DD"
  moodRating: number;
  energyLevel: number;
  disciplineScore: number;
  sleepHours: number | null;
  preMarketNotes: string | null;
  reflection: string | null;
}

function serializeEntry(e: {
  id: string;
  date: Date;
  moodRating: number;
  energyLevel: number;
  disciplineScore: number;
  sleepHours: unknown;
  preMarketNotes: string | null;
  reflection: string | null;
}): PsychologyEntry {
  return {
    id: e.id,
    date: e.date.toISOString().slice(0, 10),
    moodRating: e.moodRating,
    energyLevel: e.energyLevel,
    disciplineScore: e.disciplineScore,
    sleepHours: e.sleepHours != null ? Number(e.sleepHours) : null,
    preMarketNotes: e.preMarketNotes,
    reflection: e.reflection,
  };
}

/** Journal entries for the logged-in user in a date range, newest first —
 * used by the Psychology page's timeline. */
export async function getPsychologyEntries(
  userId: string,
  range: AnalyticsDateRange
): Promise<PsychologyEntry[]> {
  const cutoff = rangeToCutoff(range);
  const entries = await prisma.psychologyEntry.findMany({
    where: { userId, ...(cutoff ? { date: { gte: cutoff } } : {}) },
    orderBy: { date: "desc" },
  });
  return entries.map(serializeEntry);
}

/** Single day's entry (or null), used to prefill "Today's Check-in". */
export async function getPsychologyEntryByDate(
  userId: string,
  date: string
): Promise<PsychologyEntry | null> {
  const entry = await prisma.psychologyEntry.findUnique({
    where: { userId_date: { userId, date: new Date(date) } },
  });
  return entry ? serializeEntry(entry) : null;
}

// ---------------------------------------------------------------------------
// Discipline trend (disciplineScore/moodRating vs that day's realized pnl)
// ---------------------------------------------------------------------------

export interface DisciplineTrendPoint {
  date: string;
  disciplineScore: number;
  moodRating: number;
  pnl: number | null;
}

/**
 * Joins journal entries with that same day's realized pnl. Reuses
 * getCalendarHeatmap() (Module 06) for the pnl side rather than
 * re-summing trades here — one source of truth for "pnl on day X".
 */
export async function getDisciplineTrend(
  userId: string,
  range: AnalyticsDateRange
): Promise<DisciplineTrendPoint[]> {
  const cutoff = rangeToCutoff(range);
  const [entries, heatmap] = await Promise.all([
    prisma.psychologyEntry.findMany({
      where: { userId, ...(cutoff ? { date: { gte: cutoff } } : {}) },
      orderBy: { date: "asc" },
      select: { date: true, disciplineScore: true, moodRating: true },
    }),
    getCalendarHeatmap(userId, range),
  ]);

  const pnlByDate = new Map(heatmap.map((h) => [h.date, h.pnl]));

  return entries.map((e) => {
    const date = e.date.toISOString().slice(0, 10);
    return {
      date,
      disciplineScore: e.disciplineScore,
      moodRating: e.moodRating,
      pnl: pnlByDate.get(date) ?? null,
    };
  });
}

// ---------------------------------------------------------------------------
// Behavior alerts — auto-detected, no journal entry required
// ---------------------------------------------------------------------------

export interface RevengeTradeFlag {
  tradeId: string;
  symbol: string;
  entryTime: string;
  pnl: number | null;
  minutesAfterLoss: number;
  precedingLossPnl: number;
}

export interface OvertradingDay {
  date: string;
  tradeCount: number;
  pnl: number;
  averageTradeCount: number;
}

export interface StreakInfo {
  /** Positive = current win streak, negative = current loss streak, 0 = none/scratch. */
  currentStreak: number;
  longestWinStreak: number;
  longestLossStreak: number;
}

export interface BehaviorAlerts {
  revengeTrades: RevengeTradeFlag[];
  overtradingDays: OvertradingDay[];
  streaks: StreakInfo;
}

/** A trade opened within this many minutes of a losing trade's close is
 * flagged as a possible revenge trade. */
const REVENGE_WINDOW_MINUTES = 30;

/**
 * All three signals are derived from the same single query — closed trades
 * in range, ordered by exitTime — since they're all really "read the trade
 * sequence and look for a pattern," not separate DB round trips.
 *
 * Scope note: only CLOSED trades are considered (consistent with every
 * other breakdown/analytics query in the app), so a trade opened right
 * after a loss won't show up as a revenge-trade flag until it closes.
 */
export async function getBehaviorAlerts(
  userId: string,
  range: AnalyticsDateRange
): Promise<BehaviorAlerts> {
  const cutoff = rangeToCutoff(range);

  const trades = await prisma.trade.findMany({
    where: {
      userId,
      status: "CLOSED",
      ...(cutoff ? { exitTime: { gte: cutoff } } : {}),
    },
    select: { id: true, symbol: true, entryTime: true, exitTime: true, pnl: true },
    orderBy: { exitTime: "asc" },
  });

  // --- Revenge trading -----------------------------------------------
  const revengeTrades: RevengeTradeFlag[] = [];
  for (let i = 1; i < trades.length; i++) {
    const prev = trades[i - 1];
    const curr = trades[i];
    if (!prev.exitTime) continue;
    const prevPnl = prev.pnl != null ? Number(prev.pnl) : 0;
    if (prevPnl >= 0) continue;

    const minutesAfter = (curr.entryTime.getTime() - prev.exitTime.getTime()) / 60000;
    if (minutesAfter >= 0 && minutesAfter <= REVENGE_WINDOW_MINUTES) {
      revengeTrades.push({
        tradeId: curr.id,
        symbol: curr.symbol,
        entryTime: curr.entryTime.toISOString(),
        pnl: curr.pnl != null ? Number(curr.pnl) : null,
        minutesAfterLoss: Number(minutesAfter.toFixed(1)),
        precedingLossPnl: prevPnl,
      });
    }
  }

  // --- Overtrading days -------------------------------------------------
  // Bucketed by entryTime's calendar date. A day is flagged when its trade
  // count is more than 2x the user's average daily trade count over this
  // range, with a floor of 3 trades so a quiet trader's single 2-trade day
  // doesn't get flagged just because their average is low.
  const byDay = new Map<string, { count: number; pnl: number }>();
  for (const t of trades) {
    const day = t.entryTime.toISOString().slice(0, 10);
    const entry = byDay.get(day) ?? { count: 0, pnl: 0 };
    entry.count += 1;
    entry.pnl += t.pnl != null ? Number(t.pnl) : 0;
    byDay.set(day, entry);
  }
  const dayCounts = [...byDay.values()].map((d) => d.count);
  const averageTradeCount = dayCounts.length
    ? dayCounts.reduce((a, b) => a + b, 0) / dayCounts.length
    : 0;
  const overtradingDays: OvertradingDay[] = [...byDay.entries()]
    .filter(([, v]) => v.count >= 3 && v.count > averageTradeCount * 2)
    .map(([date, v]) => ({
      date,
      tradeCount: v.count,
      pnl: Number(v.pnl.toFixed(2)),
      averageTradeCount: Number(averageTradeCount.toFixed(1)),
    }))
    .sort((a, b) => b.tradeCount - a.tradeCount);

  // --- Streaks ------------------------------------------------------
  let currentStreak = 0;
  let longestWinStreak = 0;
  let longestLossStreak = 0;
  let runWin = 0;
  let runLoss = 0;
  for (const t of trades) {
    const pnl = t.pnl != null ? Number(t.pnl) : 0;
    if (pnl > 0) {
      runWin += 1;
      runLoss = 0;
      currentStreak = currentStreak > 0 ? currentStreak + 1 : 1;
    } else if (pnl < 0) {
      runLoss += 1;
      runWin = 0;
      currentStreak = currentStreak < 0 ? currentStreak - 1 : -1;
    } else {
      runWin = 0;
      runLoss = 0;
      currentStreak = 0;
    }
    longestWinStreak = Math.max(longestWinStreak, runWin);
    longestLossStreak = Math.max(longestLossStreak, runLoss);
  }

  return {
    revengeTrades,
    overtradingDays,
    streaks: { currentStreak, longestWinStreak, longestLossStreak },
  };
}
