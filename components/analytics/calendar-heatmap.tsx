"use client";

import { useMemo, useState } from "react";
import { formatCurrency } from "@/lib/currency";
import type { HeatmapDay } from "@/lib/queries/analytics-breakdowns";

interface Cell {
  date: string;
  pnl: number;
  tradeCount: number;
}

/** Builds a Sunday-start week grid spanning from the earliest to latest date in `days`. */
function buildWeeks(days: HeatmapDay[]): (Cell | null)[][] {
  if (days.length === 0) return [];

  const byDate = new Map(days.map((d) => [d.date, d]));
  const first = new Date(days[0].date + "T00:00:00");
  const last = new Date(days[days.length - 1].date + "T00:00:00");

  // Walk back to the most recent Sunday on-or-before `first`, so every
  // week column starts on Sunday.
  const start = new Date(first);
  start.setDate(start.getDate() - start.getDay());

  const weeks: (Cell | null)[][] = [];
  let week: (Cell | null)[] = [];
  const cursor = new Date(start);

  while (cursor <= last) {
    const iso = cursor.toISOString().slice(0, 10);
    const entry = byDate.get(iso);
    week.push(entry ? { date: iso, pnl: entry.pnl, tradeCount: entry.tradeCount } : { date: iso, pnl: 0, tradeCount: 0 });

    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }

  return weeks;
}

function intensity(pnl: number, maxAbsPnl: number): string {
  if (pnl === 0 || maxAbsPnl === 0) return "hsl(var(--surface-elevated))";
  const ratio = Math.min(1, Math.abs(pnl) / maxAbsPnl);
  const alpha = 0.15 + ratio * 0.75; // keep a visible floor, scale up to strong
  const varName = pnl > 0 ? "--profit" : "--loss";
  return `hsl(var(${varName}) / ${alpha})`;
}

export function CalendarHeatmap({
  data,
  currency,
}: {
  data: HeatmapDay[];
  currency: string;
}) {
  const [hovered, setHovered] = useState<Cell | null>(null);

  const weeks = useMemo(() => buildWeeks(data), [data]);
  const maxAbsPnl = useMemo(
    () => Math.max(1, ...data.map((d) => Math.abs(d.pnl))),
    [data]
  );

  if (data.length === 0) {
    return (
      <div className="rounded-card border border-border bg-surface p-6 text-center">
        <p className="text-sm text-text-secondary">
          No closed trades in this period yet - your daily P&amp;L calendar
          will appear here once you have some.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-text-primary">
          Daily P&amp;L
        </h2>
        {hovered && hovered.tradeCount > 0 && (
          <span className="text-xs text-text-secondary">
            {hovered.date} · {hovered.tradeCount} trade
            {hovered.tradeCount !== 1 ? "s" : ""} ·{" "}
            <span className={hovered.pnl >= 0 ? "text-profit" : "text-loss"}>
              {formatCurrency(hovered.pnl, currency, { showPlusSign: true })}
            </span>
          </span>
        )}
      </div>

      <div className="flex gap-1 overflow-x-auto pb-2">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((cell, di) =>
              cell ? (
                <div
                  key={di}
                  onMouseEnter={() => setHovered(cell)}
                  onMouseLeave={() => setHovered(null)}
                  className="h-3 w-3 rounded-sm"
                  style={{ backgroundColor: intensity(cell.pnl, maxAbsPnl) }}
                  title={`${cell.date}: ${cell.tradeCount} trade(s)`}
                />
              ) : (
                <div key={di} className="h-3 w-3" />
              )
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-text-secondary">
        <span>Loss</span>
        <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: "hsl(var(--loss) / 0.6)" }} />
        <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: "hsl(var(--surface-elevated))" }} />
        <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: "hsl(var(--profit) / 0.6)" }} />
        <span>Profit</span>
      </div>
    </div>
  );
}
