"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StrategyForm } from "@/components/strategies/strategy-form";
import { DeleteStrategyButton } from "@/components/strategies/delete-strategy-button";
import { formatCurrency } from "@/lib/currency";
import type { StrategyDetail } from "@/lib/queries/strategies";
import type { StrategyBreakdown } from "@/lib/queries/analytics-breakdowns";

export function StrategyDetailClient({
  strategy,
  performance,
  currency,
}: {
  strategy: StrategyDetail;
  performance: StrategyBreakdown | null;
  currency: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-text-primary">Edit Strategy</h1>
        <StrategyForm
          initialValues={strategy}
          onSaved={() => {
            setEditing(false);
            router.refresh();
          }}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  // Rules are stored as freeform text, one rule per line (see
  // lib/validations/strategy.ts) — rendered here as a simple checklist.
  const rulesList = strategy.rules
    ? strategy.rules
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-text-primary">{strategy.name}</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil size={16} />
            Edit
          </Button>
          <DeleteStrategyButton strategyId={strategy.id} />
        </div>
      </div>

      {strategy.description && (
        <div className="rounded-card border border-border bg-surface p-6">
          <p className="mb-2 text-xs text-text-secondary">Description</p>
          <p className="text-sm text-text-primary">{strategy.description}</p>
        </div>
      )}

      <div className="rounded-card border border-border bg-surface p-6">
        <p className="mb-3 text-xs text-text-secondary">Rules</p>
        {rulesList.length === 0 ? (
          <p className="text-sm text-text-secondary">No rules written yet.</p>
        ) : (
          <ul className="space-y-2">
            {rulesList.map((rule, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-text-primary">
                <span className="mt-0.5 h-4 w-4 shrink-0 rounded border border-border" />
                {rule}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-card border border-border bg-surface p-6">
        <p className="mb-3 text-xs text-text-secondary">
          Performance (all-time, closed trades)
        </p>
        {!performance || performance.tradeCount === 0 ? (
          <p className="text-sm text-text-secondary">
            No closed trades linked to this strategy yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-text-secondary">Trades</p>
              <p className="font-numeric text-lg font-semibold text-text-primary">
                {performance.tradeCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-secondary">Win Rate</p>
              <p className="font-numeric text-lg font-semibold text-text-primary">
                {performance.winRate.toFixed(0)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-text-secondary">P&amp;L</p>
              <p
                className={
                  "font-numeric text-lg font-semibold " +
                  (performance.pnl >= 0 ? "text-profit" : "text-loss")
                }
              >
                {formatCurrency(performance.pnl, currency, { showPlusSign: true })}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
