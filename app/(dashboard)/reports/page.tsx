export const dynamic = "force-dynamic";

import { Suspense } from "react";
import Link from "next/link";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { auth } from "@/auth";
import { getAnalytics, type AnalyticsDateRange } from "@/lib/queries/analytics";
import { getUserCurrency, getUserProfile } from "@/lib/queries/user";
import { getUserBilling, isPaidPlan } from "@/lib/queries/billing";
import { formatCurrency } from "@/lib/currency";
import { StatCard } from "@/components/ui/stat-card";
import { DateRangeSelector } from "@/components/analytics/date-range-selector";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Reports — TradeDiary",
};

function isValidRange(value: string | undefined): value is AnalyticsDateRange {
  return value === "30d" || value === "90d" || value === "all";
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: { range?: string };
}) {
  const range: AnalyticsDateRange = isValidRange(searchParams.range) ? searchParams.range : "30d";

  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;

  const [analytics, currency, profile, billing] = await Promise.all([
    getAnalytics(userId, range),
    getUserCurrency(userId),
    getUserProfile(userId),
    getUserBilling(userId),
  ]);
  const isPro = isPaidPlan(billing.plan);

  // Same derivation the PDF route uses (app/(dashboard)/reports/export/pdf/route.ts)
  // so the numbers on this page always match what gets exported — both
  // read off the same range-scoped equity curve, not a separate query.
  const totalPnl =
    analytics.equityCurve.length > 0
      ? analytics.equityCurve[analytics.equityCurve.length - 1].cumulativePnl
      : null;
  const winCount = analytics.equityCurve.filter((p) => p.tradePnl > 0).length;
  const winRate =
    analytics.stats.closedTradeCount > 0
      ? Number(((winCount / analytics.stats.closedTradeCount) * 100).toFixed(1))
      : null;

  const totalPnlValue = totalPnl == null ? "—" : formatCurrency(totalPnl, currency, { showPlusSign: true });
  const totalPnlTone: "profit" | "loss" | "neutral" =
    totalPnl == null ? "neutral" : totalPnl >= 0 ? "profit" : "loss";
  const winRateValue = winRate == null ? "—" : `${winRate}%`;
  const profitFactorValue = analytics.stats.profitFactorIsInfinite
    ? "\u221e"
    : analytics.stats.profitFactor != null
    ? analytics.stats.profitFactor.toFixed(2)
    : "—";
  const maxDrawdownValue =
    analytics.stats.maxDrawdown != null ? formatCurrency(analytics.stats.maxDrawdown, currency) : "—";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Reports</h1>
          <p className="text-sm text-text-secondary">
            A shareable performance summary for {profile.name} — export as PDF for a prop-firm
            evaluator, a mentor, or your own records.
          </p>
        </div>
        <Suspense fallback={<div className="h-10 w-64 rounded-control bg-surface" />}>
          <DateRangeSelector current={range} />
        </Suspense>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total P&L" value={totalPnlValue} tone={totalPnlTone} />
        <StatCard label="Win Rate" value={winRateValue} />
        <StatCard label="Closed Trades" value={`${analytics.stats.closedTradeCount}`} />
        <StatCard label="Profit Factor" value={profitFactorValue} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Expectancy / Trade"
          value={
            analytics.stats.expectancy != null
              ? formatCurrency(analytics.stats.expectancy, currency, { showPlusSign: true })
              : "—"
          }
          tone={
            analytics.stats.expectancy == null ? "neutral" : analytics.stats.expectancy >= 0 ? "profit" : "loss"
          }
        />
        <StatCard label="Max Drawdown" value={maxDrawdownValue} tone="loss" />
        <StatCard
          label="Avg R-Multiple"
          value={analytics.stats.avgRMultiple != null ? `${analytics.stats.avgRMultiple.toFixed(2)}R` : "—"}
        />
      </div>

      <div className="rounded-card border border-border bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <FileDown size={20} className="mt-0.5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold text-text-primary">Performance Report (PDF)</p>
              <p className="mt-1 text-xs text-text-secondary">
                Summary stats and your top symbols for the selected period, formatted as a clean,
                branded report — no login required to view once downloaded.
                {!isPro && " Pro plan required."}
              </p>
            </div>
          </div>
          {isPro ? (
            <a
              href={`/reports/export/pdf?range=${range}`}
              className={buttonVariants("primary", "md")}
            >
              Export PDF
            </a>
          ) : (
            <Link href="/settings/billing?feature=pdf-report" className={buttonVariants("primary", "md")}>
              Upgrade to Pro
            </Link>
          )}
        </div>
      </div>

      <div className="rounded-card border border-border bg-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <FileSpreadsheet size={20} className="mt-0.5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold text-text-primary">Trade History (CSV)</p>
              <p className="mt-1 text-xs text-text-secondary">
                Every field for every trade, respecting whatever filters you have active — export
                from the Trade Journal page.
              </p>
            </div>
          </div>
          <Link href="/trades" className={buttonVariants("outline", "md")}>
            Go to Trade Journal
          </Link>
        </div>
      </div>
    </div>
  );
}
