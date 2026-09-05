import Link from "next/link";
import { AlertTriangle, Flame, Snowflake } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/currency";
import type { BehaviorAlerts } from "@/lib/queries/psychology";

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function BehaviorAlertsPanel({
  alerts,
  currency,
}: {
  alerts: BehaviorAlerts;
  currency: string;
}) {
  const { revengeTrades, overtradingDays, streaks } = alerts;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Streaks */}
      <div className="rounded-card border border-border bg-surface p-5">
        <div className="mb-3 flex items-center gap-2">
          {streaks.currentStreak >= 0 ? (
            <Flame size={16} className="text-profit" />
          ) : (
            <Snowflake size={16} className="text-loss" />
          )}
          <h3 className="text-sm font-semibold text-text-primary">Streaks</h3>
        </div>
        <p className="font-numeric text-2xl font-bold text-text-primary">
          {streaks.currentStreak === 0
            ? "—"
            : `${Math.abs(streaks.currentStreak)} ${streaks.currentStreak > 0 ? "win" : "loss"}${
                Math.abs(streaks.currentStreak) === 1 ? "" : "es"
              }`}
        </p>
        <p className="mt-1 text-xs text-text-secondary">Current streak</p>
        <div className="mt-4 flex gap-4 border-t border-border pt-3 text-xs text-text-secondary">
          <span>
            Longest win: <span className="font-medium text-profit">{streaks.longestWinStreak}</span>
          </span>
          <span>
            Longest loss: <span className="font-medium text-loss">{streaks.longestLossStreak}</span>
          </span>
        </div>
      </div>

      {/* Revenge trading */}
      <div className="rounded-card border border-border bg-surface p-5">
        <div className="mb-3 flex items-center gap-2">
          <AlertTriangle size={16} className={revengeTrades.length > 0 ? "text-loss" : "text-text-secondary"} />
          <h3 className="text-sm font-semibold text-text-primary">Possible Revenge Trades</h3>
        </div>
        {revengeTrades.length === 0 ? (
          <p className="text-sm text-text-secondary">
            None detected — no trade opened within 30 minutes of a loss.
          </p>
        ) : (
          <ul className="space-y-2">
            {revengeTrades.slice(0, 5).map((rt) => (
              <li key={rt.tradeId}>
                <Link
                  href={`/trades/${rt.tradeId}`}
                  className="flex items-center justify-between rounded-control px-2 py-1.5 text-sm hover:bg-surface-elevated"
                >
                  <span className="text-text-primary">
                    {rt.symbol}
                    <span className="ml-1.5 text-xs text-text-secondary">
                      {rt.minutesAfterLoss}m after a loss
                    </span>
                  </span>
                  <span
                    className={
                      "font-numeric text-xs " + ((rt.pnl ?? 0) >= 0 ? "text-profit" : "text-loss")
                    }
                  >
                    {rt.pnl != null ? formatCurrency(rt.pnl, currency, { showPlusSign: true }) : "—"}
                  </span>
                </Link>
              </li>
            ))}
            {revengeTrades.length > 5 && (
              <p className="px-2 text-xs text-text-secondary">
                +{revengeTrades.length - 5} more in this period
              </p>
            )}
          </ul>
        )}
      </div>

      {/* Overtrading days */}
      <div className="rounded-card border border-border bg-surface p-5">
        <div className="mb-3 flex items-center gap-2">
          <AlertTriangle
            size={16}
            className={overtradingDays.length > 0 ? "text-loss" : "text-text-secondary"}
          />
          <h3 className="text-sm font-semibold text-text-primary">Overtrading Days</h3>
        </div>
        {overtradingDays.length === 0 ? (
          <p className="text-sm text-text-secondary">
            None detected — no day with more than 2x your average trade count.
          </p>
        ) : (
          <ul className="space-y-2">
            {overtradingDays.slice(0, 5).map((day) => (
              <li key={day.date} className="flex items-center justify-between px-2 py-1.5 text-sm">
                <span className="text-text-primary">
                  {formatDate(day.date)}
                  <span className="ml-1.5 text-xs text-text-secondary">
                    {day.tradeCount} trades (avg {day.averageTradeCount})
                  </span>
                </span>
                <Badge tone={day.pnl >= 0 ? "profit" : "loss"}>
                  {formatCurrency(day.pnl, currency, { showPlusSign: true })}
                </Badge>
              </li>
            ))}
            {overtradingDays.length > 5 && (
              <p className="px-2 text-xs text-text-secondary">
                +{overtradingDays.length - 5} more in this period
              </p>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
