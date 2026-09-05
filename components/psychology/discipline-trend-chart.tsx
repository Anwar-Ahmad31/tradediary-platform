"use client";

import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatCurrency } from "@/lib/currency";
import type { DisciplineTrendPoint } from "@/lib/queries/psychology";

function formatAxisDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function DisciplineTrendChart({
  data,
  currency = "INR",
}: {
  data: DisciplineTrendPoint[];
  currency?: string;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-card border border-border bg-surface">
        <p className="max-w-sm text-center text-sm text-text-secondary">
          No journal check-ins in this period yet — log a few days to see
          whether your discipline score tracks with your P&amp;L.
        </p>
      </div>
    );
  }

  return (
    <div className="h-72 rounded-card border border-border bg-surface p-4">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="date"
            tickFormatter={formatAxisDate}
            stroke="hsl(var(--text-secondary))"
            fontSize={12}
            tickLine={false}
          />
          <YAxis
            yAxisId="discipline"
            domain={[1, 5]}
            allowDecimals={false}
            stroke="hsl(var(--text-secondary))"
            fontSize={12}
            tickLine={false}
            width={30}
          />
          <YAxis
            yAxisId="pnl"
            orientation="right"
            stroke="hsl(var(--text-secondary))"
            fontSize={12}
            tickLine={false}
            tickFormatter={(v) => formatCurrency(v, currency)}
            width={80}
          />
          <Tooltip
            labelFormatter={(label: string) => formatAxisDate(label)}
            formatter={(value: number, name: string) =>
              name === "P&L" ? formatCurrency(value, currency) : `${value}/5`
            }
            contentStyle={{
              backgroundColor: "hsl(var(--surface))",
              border: "1px solid hsl(var(--border))",
              borderRadius: 8,
              fontSize: 13,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line
            yAxisId="discipline"
            type="monotone"
            dataKey="disciplineScore"
            name="Discipline"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            yAxisId="pnl"
            type="monotone"
            dataKey="pnl"
            name="P&L"
            stroke="hsl(var(--profit))"
            strokeWidth={2}
            dot={{ r: 3 }}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
