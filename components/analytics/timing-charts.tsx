"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import { ResponsiveContainer } from "recharts";
import { formatCurrency } from "@/lib/currency";
import type { DayOfWeekBreakdown, HourOfDayBreakdown } from "@/lib/queries/analytics-breakdowns";

function barColor(pnl: number) {
  if (pnl > 0) return "hsl(var(--profit))";
  if (pnl < 0) return "hsl(var(--loss))";
  return "hsl(var(--border))";
}

function ChartShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <h2 className="mb-3 text-sm font-semibold text-text-primary">{title}</h2>
      <div className="h-56">{children}</div>
    </div>
  );
}

export function DayOfWeekChart({
  data,
  currency,
}: {
  data: DayOfWeekBreakdown[];
  currency: string;
}) {
  return (
    <ChartShell title="P&L by Day of Week">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis
            dataKey="dayLabel"
            stroke="hsl(var(--text-secondary))"
            fontSize={12}
            tickLine={false}
          />
          <YAxis
            stroke="hsl(var(--text-secondary))"
            fontSize={12}
            tickLine={false}
            tickFormatter={(v) => formatCurrency(v, currency)}
            width={70}
          />
          <Tooltip
            formatter={(value: number) => formatCurrency(value, currency)}
            contentStyle={{
              backgroundColor: "hsl(var(--surface))",
              border: "1px solid hsl(var(--border))",
              borderRadius: 8,
              fontSize: 13,
            }}
          />
          <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.dayOfWeek} fill={barColor(d.pnl)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

export function HourOfDayChart({
  data,
  currency,
}: {
  data: HourOfDayBreakdown[];
  currency: string;
}) {
  return (
    <ChartShell title="P&L by Hour of Day">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis
            dataKey="hour"
            tickFormatter={(h) => `${h}:00`}
            stroke="hsl(var(--text-secondary))"
            fontSize={11}
            tickLine={false}
            interval={2}
          />
          <YAxis
            stroke="hsl(var(--text-secondary))"
            fontSize={12}
            tickLine={false}
            tickFormatter={(v) => formatCurrency(v, currency)}
            width={70}
          />
          <Tooltip
            formatter={(value: number) => formatCurrency(value, currency)}
            labelFormatter={(h: number) => `${h}:00`}
            contentStyle={{
              backgroundColor: "hsl(var(--surface))",
              border: "1px solid hsl(var(--border))",
              borderRadius: 8,
              fontSize: 13,
            }}
          />
          <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.hour} fill={barColor(d.pnl)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}
