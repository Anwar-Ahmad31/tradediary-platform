export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { getUserCurrency } from "@/lib/queries/user";
import { getTagBreakdown } from "@/lib/queries/analytics-breakdowns";
import {
  getPsychologyEntries,
  getPsychologyEntryByDate,
  getDisciplineTrend,
  getBehaviorAlerts,
} from "@/lib/queries/psychology";
import type { AnalyticsDateRange } from "@/lib/queries/analytics";
import { DateRangeSelector } from "@/components/analytics/date-range-selector";
import { BreakdownTable, type BreakdownRow } from "@/components/analytics/breakdown-table";
import { JournalEntryForm } from "@/components/psychology/journal-entry-form";
import { JournalTimeline } from "@/components/psychology/journal-timeline";
import { BehaviorAlertsPanel } from "@/components/psychology/behavior-alerts";
import { DisciplineTrendChart } from "@/components/psychology/discipline-trend-chart";
import { tagTypeLabel } from "@/lib/constants/tag-types";

export const metadata = {
  title: "Psychology — TradeDiary",
};

function isValidRange(value: string | undefined): value is AnalyticsDateRange {
  return value === "30d" || value === "90d" || value === "all";
}

function todayString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export default async function PsychologyPage({
  searchParams,
}: {
  searchParams: { range?: string };
}) {
  const range: AnalyticsDateRange = isValidRange(searchParams.range) ? searchParams.range : "30d";

  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const today = todayString();

  const [currency, todaysEntry, entries, trend, alerts, tagBreakdown] = await Promise.all([
    getUserCurrency(userId),
    getPsychologyEntryByDate(userId, today),
    getPsychologyEntries(userId, range),
    getDisciplineTrend(userId, range),
    getBehaviorAlerts(userId, range),
    getTagBreakdown(userId, range),
  ]);

  const pastEntries = entries.filter((e) => e.date !== today);

  const psychologyBreakdown = tagBreakdown
    .filter((t) => t.tagType === "MISTAKE" || t.tagType === "EMOTION")
    .slice()
    .sort((a, b) => a.pnl - b.pnl);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Psychology</h1>
          <p className="text-sm text-text-secondary">
            The mental side of trading — daily mindset, behavior patterns, and
            how they line up with your results.
          </p>
        </div>
        <DateRangeSelector current={range} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text-primary">Today&apos;s Check-in</h2>
        <div className="rounded-card border border-border bg-surface p-6">
          <JournalEntryForm date={today} initialEntry={todaysEntry} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text-primary">Behavior Patterns</h2>
        <BehaviorAlertsPanel alerts={alerts} currency={currency} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text-primary">Discipline vs. P&amp;L</h2>
        <DisciplineTrendChart data={trend} currency={currency} />
      </section>

      <section className="space-y-3">
        <BreakdownTable
          title="Mistake & Emotion Breakdown (worst P&L first)"
          currency={currency}
          emptyMessage="No mistake or emotion tags on your closed trades yet — tag a trade from its detail page to start spotting patterns."
          rows={psychologyBreakdown.map(
            (t): BreakdownRow => ({
              key: t.tagId,
              label: `${t.tagName} (${tagTypeLabel(t.tagType)})`,
              pnl: t.pnl,
              tradeCount: t.tradeCount,
              winRate: t.winRate,
              dotColor: t.tagColor,
            })
          )}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text-primary">Past Check-ins</h2>
        <JournalTimeline entries={pastEntries} />
      </section>
    </div>
  );
}
