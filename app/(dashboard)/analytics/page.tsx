export const dynamic = "force-dynamic";

import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { auth } from "@/auth";
import { getUserCurrency } from "@/lib/queries/user";
import { getAnalytics, type AnalyticsDateRange } from "@/lib/queries/analytics";
import {
  getSymbolBreakdown,
  getStrategyBreakdown,
  getTagBreakdown,
  getTimingBreakdown,
  getCalendarHeatmap,
} from "@/lib/queries/analytics-breakdowns";
import { formatCurrency } from "@/lib/currency";
import { StatCard } from "@/components/ui/stat-card";
import { EquityCurveChart } from "@/components/analytics/equity-curve-chart";
import { DateRangeSelector } from "@/components/analytics/date-range-selector";
import { BreakdownTable, type BreakdownRow } from "@/components/analytics/breakdown-table";
import { DayOfWeekChart, HourOfDayChart } from "@/components/analytics/timing-charts";
import { CalendarHeatmap } from "@/components/analytics/calendar-heatmap";

export const metadata = {
  title: "Analytics — TradeDiary",
};

function isValidRange(value: string | undefined): value is AnalyticsDateRange {
  return value === "30d" || value === "90d" || value === "all";
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: { range?: string };
}) {
  const range: AnalyticsDateRange = isValidRange(searchParams.range)
    ? searchParams.range
    : "all";

  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;

  const [{ equityCurve, stats }, currency, symbolBreakdown, strategyBreakdown, tagBreakdown, timing, heatmap] =
    await Promise.all([
      getAnalytics(userId, range),
      getUserCurrency(userId),
      getSymbolBreakdown(userId, range),
      getStrategyBreakdown(userId, range),
      getTagBreakdown(userId, range),
      getTimingBreakdown(userId, range),
      getCalendarHeatmap(userId, range),
    ]);

  const profitFactorValue = stats.profitFactorIsInfinite
    ? "∞"
    : stats.profitFactor != null
    ? stats.profitFactor.toFixed(2)
    : "—";
  const profitFactorTone: "profit" | "loss" | "neutral" =
    stats.profitFactor == null && !stats.profitFactorIsInfinite
      ? "neutral"
      : stats.profitFactorIsInfinite || (stats.profitFactor ?? 0) >= 1
      ? "profit"
      : "loss";

  const expectancyValue =
    stats.expectancy != null
      ? formatCurrency(stats.expectancy, currency, { showPlusSign: true })
      : "—";
  const expectancyTone: "profit" | "loss" | "neutral" =
    stats.expectancy == null ? "neutral" : stats.expectancy >= 0 ? "profit" : "loss";

  const maxDrawdownValue =
    stats.maxDrawdown != null ? formatCurrency(stats.maxDrawdown, currency) : "—";

  const avgRMultipleValue =
    stats.avgRMultiple != null ? `${stats.avgRMultiple.toFixed(2)}R` : "—";
  const avgRMultipleTone: "profit" | "loss" | "neutral" =
    stats.avgRMultiple == null ? "neutral" : stats.avgRMultiple >= 0 ? "profit" : "loss";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Analytics</h1>
          <p className="text-sm text-text-secondary">
            Performance across your closed trades.
          </p>
        </div>
        <Suspense fallback={<div className="h-10 w-64 rounded-control bg-surface" />}>
          <DateRangeSelector current={range} />
        </Suspense>
      </div>

      <EquityCurveChart data={equityCurve} currency={currency} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Profit Factor" value={profitFactorValue} tone={profitFactorTone} />
        <StatCard label="Expectancy / Trade" value={expectancyValue} tone={expectancyTone} />
        <StatCard
          label="Max Drawdown"
          value={maxDrawdownValue}
          tone={stats.maxDrawdown != null ? "loss" : "neutral"}
        />
        <StatCard
          label="Avg R-Multiple"
          value={avgRMultipleValue}
          tone={avgRMultipleTone}
        />
      </div>

      {stats.closedTradeCount > 0 && stats.rMultipleTradeCount === 0 && (
        <p className="text-xs text-text-secondary">
          Avg R-Multiple needs a Stop Loss set on your trades — none of your
          closed trades in this period have one yet.
        </p>
      )}

      {stats.closedTradeCount === 0 && (
        <div className="rounded-card border border-border bg-surface p-6 text-center">
          <p className="text-sm text-text-secondary">
            No closed trades in this period yet. Analytics will fill in once
            you close a few trades.
          </p>
        </div>
      )}

      {/* Module 06 — breakdowns, shown as sections below the core stats */}
      {stats.closedTradeCount > 0 && (
        <div className="space-y-6">
          <CalendarHeatmap data={heatmap} currency={currency} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <DayOfWeekChart data={timing.byDayOfWeek} currency={currency} />
            <HourOfDayChart data={timing.byHourOfDay} currency={currency} />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <BreakdownTable
              title="By Symbol"
              currency={currency}
              emptyMessage="No closed trades yet."
              rows={symbolBreakdown.map(
                (s): BreakdownRow => ({
                  key: s.symbol,
                  label: s.symbol,
                  pnl: s.pnl,
                  tradeCount: s.tradeCount,
                  winRate: s.winRate,
                })
              )}
            />
            <BreakdownTable
              title="By Strategy"
              currency={currency}
              emptyMessage="No closed trades yet."
              rows={strategyBreakdown.map(
                (s): BreakdownRow => ({
                  key: s.strategyId ?? "none",
                  label: s.strategyName,
                  pnl: s.pnl,
                  tradeCount: s.tradeCount,
                  winRate: s.winRate,
                })
              )}
            />
          </div>

          <BreakdownTable
            title="By Tag"
            currency={currency}
            emptyMessage="No tags on your closed trades yet — tag a trade from its detail page."
            rows={tagBreakdown.map(
              (t): BreakdownRow => ({
                key: t.tagId,
                label: t.tagName,
                pnl: t.pnl,
                tradeCount: t.tradeCount,
                winRate: t.winRate,
                dotColor: t.tagColor,
              })
            )}
          />

          <Link
            href="/psychology"
            className="flex items-center justify-between rounded-card border border-border bg-surface p-5 transition-colors hover:bg-surface-elevated"
          >
            <div>
              <p className="text-sm font-medium text-text-primary">
                Want the full psychology picture?
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Daily mood/discipline journal, revenge-trading and
                overtrading alerts, streaks, and a discipline-vs-P&amp;L
                trend — all on the dedicated Psychology page.
              </p>
            </div>
            <ArrowRight size={18} className="shrink-0 text-text-secondary" />
          </Link>
        </div>
      )}
    </div>
  );
}
