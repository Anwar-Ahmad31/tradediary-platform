"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatCurrency } from "@/lib/currency";
import type { EquityPoint } from "@/lib/queries/analytics";

function formatAxisDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function EquityCurveChart({
  data,
  currency = "INR",
}: {
  data: EquityPoint[];
  currency?: string;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-card border border-border bg-surface">
        <p className="text-sm text-text-secondary">
          No closed trades in this period yet — your equity curve will
          appear here once you have some.
        </p>
      </div>
    );
  }

  return (
    <div className="h-72 rounded-card border border-border bg-surface p-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="date"
            tickFormatter={formatAxisDate}
            stroke="hsl(var(--text-secondary))"
            fontSize={12}
            tickLine={false}
          />
          <YAxis
            stroke="hsl(var(--text-secondary))"
            fontSize={12}
            tickLine={false}
            tickFormatter={(v) => formatCurrency(v, currency)}
            width={80}
          />
          <Tooltip
            formatter={(value: number) => formatCurrency(value, currency)}
            labelFormatter={(label: string) =>
              new Date(label).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            }
            contentStyle={{
              backgroundColor: "hsl(var(--surface))",
              border: "1px solid hsl(var(--border))",
              borderRadius: 8,
              fontSize: 13,
            }}
          />
          <Line
            type="monotone"
            dataKey="cumulativePnl"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
