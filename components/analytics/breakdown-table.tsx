import { formatCurrency } from "@/lib/currency";
import { Badge } from "@/components/ui/badge";

export interface BreakdownRow {
  key: string;
  label: string;
  pnl: number;
  tradeCount: number;
  winRate: number;
  dotColor?: string; // optional swatch, used for tags
}

export function BreakdownTable({
  title,
  rows,
  currency,
  emptyMessage,
}: {
  title: string;
  rows: BreakdownRow[];
  currency: string;
  emptyMessage: string;
}) {
  return (
    <div className="rounded-card border border-border bg-surface">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
      </div>

      {rows.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-text-secondary">
          {emptyMessage}
        </p>
      ) : (
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-secondary">
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Trades</th>
              <th className="px-4 py-2 font-medium">Win Rate</th>
              <th className="px-4 py-2 font-medium">P&amp;L</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-border">
                <td className="px-4 py-2.5 font-medium text-text-primary">
                  <span className="flex items-center gap-2">
                    {row.dotColor && (
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: row.dotColor }}
                      />
                    )}
                    {row.label}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-text-secondary">
                  {row.tradeCount}
                </td>
                <td className="px-4 py-2.5">
                  <Badge tone={row.winRate >= 50 ? "profit" : "neutral"}>
                    {row.winRate.toFixed(0)}%
                  </Badge>
                </td>
                <td
                  className={
                    "px-4 py-2.5 font-numeric " +
                    (row.pnl >= 0 ? "text-profit" : "text-loss")
                  }
                >
                  {formatCurrency(row.pnl, currency, { showPlusSign: true })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
