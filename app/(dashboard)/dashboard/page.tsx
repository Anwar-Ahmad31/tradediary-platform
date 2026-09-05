export const dynamic = "force-dynamic";

import Link from "next/link";
import { StatCard } from "@/components/ui/stat-card";
import { auth } from "@/auth";
import { getDashboardStats } from "@/lib/queries/dashboard";
import { getUserCurrency, getUserProfile } from "@/lib/queries/user";
import { formatCurrency } from "@/lib/currency";
import { getHourInTimezone, greetingForHour, firstName } from "@/lib/greeting";

export default async function DashboardPage() {
  // Route is already protected by middleware.ts, so a session is guaranteed
  // here — see auth.ts / CLAUDE.md "Decisions already made" (JWT sessions).
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }
  const userId = session.user.id;

  const [stats, currency, profile] = await Promise.all([
    getDashboardStats(userId),
    getUserCurrency(userId),
    getUserProfile(userId),
  ]);

  const greeting = greetingForHour(getHourInTimezone(profile.timezone));

  // Zero/empty states: show "—" rather than $0.00 or 0.00%, which would
  // otherwise look like a real (bad) track record for a brand new user.
  const totalPnlValue =
    stats.totalPnl == null ? "—" : formatCurrency(stats.totalPnl, currency, { showPlusSign: true });
  const totalPnlTone: "profit" | "loss" | "neutral" =
    stats.totalPnl == null ? "neutral" : stats.totalPnl >= 0 ? "profit" : "loss";

  const winRateValue = stats.winRate == null ? "—" : `${stats.winRate}%`;

  const totalTradesValue =
    stats.totalTrades === 0
      ? "0"
      : `${stats.totalTrades} · ${stats.openTrades} open`;

  const avgRiskRewardValue =
    stats.avgWin != null && stats.avgLoss != null && stats.avgLoss > 0
      ? `${(stats.avgWin / stats.avgLoss).toFixed(2)}R`
      : "—";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">
          {greeting}, {firstName(profile.name)} 👋
        </h1>
        <Link
          href="/trades/new"
          className="rounded-control bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          + New Trade
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total P&L" value={totalPnlValue} tone={totalPnlTone} />
        <StatCard label="Win Rate" value={winRateValue} tone="neutral" />
        <StatCard label="Total Trades" value={totalTradesValue} tone="neutral" />
        <StatCard label="Avg Risk:Reward" value={avgRiskRewardValue} tone="neutral" />
      </div>

      <div className="rounded-card border border-border bg-surface p-6">
        <p className="text-sm text-text-secondary">
          {stats.totalTrades === 0
            ? "No trades yet. Log your first trade to see your equity curve and performance breakdown here."
            : `${stats.closedTrades} closed, ${stats.openTrades} still open. Equity curve and performance breakdown land in a later module.`}
        </p>
      </div>
    </div>
  );
}
