"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Datetime12hInput } from "@/components/ui/datetime-12h-input";
import { createTrade, updateTrade, type ActionResult } from "@/app/(dashboard)/trades/actions";
import { calculatePnl } from "@/lib/trade-calculations";
import { formatCurrency } from "@/lib/currency";
import { SETUP_OPTIONS } from "@/lib/constants/trade-setups";
import { TagPicker } from "@/components/trades/tag-picker";
import type { UserTag } from "@/lib/queries/tags";
import {
  PRE_TRADE_MINDSET_OPTIONS,
  IN_TRADE_MINDSET_OPTIONS,
  MISTAKE_OPTIONS,
} from "@/lib/constants/trade-psychology";

// Minimal shape used to prefill the form on the edit page.
// (Prisma's generated Trade type is fine to pass here too.)
export interface TradeFormValues {
  id?: string;
  assetClass: "FOREX" | "CRYPTO" | "STOCK" | "OPTIONS" | "FUTURES";
  symbol: string;
  direction: "LONG" | "SHORT";
  entryPrice: number | string;
  exitPrice?: number | string | null;
  quantity: number | string;
  entryTime: string; // datetime-local input string
  exitTime?: string | null;
  fees?: number | string;
  stopLoss?: number | string | null;
  takeProfit?: number | string | null;
  notes?: string | null;
  preTradeMindset?: string | null;
  inTradeMindset?: string | null;
  primaryMistake?: string | null;
  psychologyNotes?: string | null;
  setup?: string | null;
  strategyId?: string | null;
  tagIds?: string[];
  metadata?: { strike?: number; expiry?: string; optionType?: "CALL" | "PUT" } | null;
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <>
      {messages.map((msg) => (
        <p key={msg} className="mt-1 text-xs text-loss">
          {msg}
        </p>
      ))}
    </>
  );
}

/** Local "YYYY-MM-DDTHH:mm" string a <input type="datetime-local"> expects. */
function nowForDatetimeLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function TradeForm({
  initialValues,
  currency = "INR",
  allTags = [],
  allStrategies = [],
}: {
  initialValues?: TradeFormValues;
  currency?: string;
  allTags?: UserTag[];
  allStrategies?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const isEditing = Boolean(initialValues?.id);

  const [assetClass, setAssetClass] = useState(initialValues?.assetClass ?? "STOCK");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Live P&L preview — mirrors the exact same calculatePnl() used server-side
  // in actions.ts, so what you see here while filling the form is what gets
  // saved. Kept as separate state (not making the whole form controlled) so
  // it only tracks the handful of fields the calculation actually needs.
  const [calcInputs, setCalcInputs] = useState({
    direction: initialValues?.direction ?? "LONG",
    entryPrice: initialValues?.entryPrice?.toString() ?? "",
    exitPrice: initialValues?.exitPrice?.toString() ?? "",
    quantity: initialValues?.quantity?.toString() ?? "",
    fees: initialValues?.fees?.toString() ?? "0",
    stopLoss: initialValues?.stopLoss?.toString() ?? "",
    takeProfit: initialValues?.takeProfit?.toString() ?? "",
  });

  function updateCalc(field: keyof typeof calcInputs, value: string) {
    setCalcInputs((prev) => ({ ...prev, [field]: value }));
  }

  // General live P&L preview — the ACTUAL trade's entry vs exit price
  // (this is what gets saved as Trade.pnl), separate from the Stop
  // Loss/Take Profit *target* previews below (those use entry vs. a
  // hypothetical price, not the real exit). Brought back after feedback —
  // it existed before the SL/TP previews were added and got dropped in
  // that pass; both are genuinely useful for different questions ("what
  // did/would this trade make" vs "what's my risk/reward at my levels").
  const estimatedPnl = useMemo(() => {
    const entry = Number(calcInputs.entryPrice);
    const exit = Number(calcInputs.exitPrice);
    const qty = Number(calcInputs.quantity);
    if (
      calcInputs.entryPrice === "" ||
      calcInputs.exitPrice === "" ||
      calcInputs.quantity === "" ||
      !Number.isFinite(entry) ||
      !Number.isFinite(exit) ||
      !Number.isFinite(qty)
    ) {
      return null;
    }
    return calculatePnl({
      direction: calcInputs.direction as "LONG" | "SHORT",
      entryPrice: entry,
      exitPrice: exit,
      quantity: qty,
      fees: Number(calcInputs.fees) || 0,
    });
  }, [
    calcInputs.entryPrice,
    calcInputs.exitPrice,
    calcInputs.quantity,
    calcInputs.fees,
    calcInputs.direction,
  ]);

  // Potential loss/profit *at the target prices* — computed from entry vs.
  // Stop Loss / Take Profit, not from the trade's actual exit price. Shown
  // right next to each field so the risk/reward is visible while setting
  // them, instead of a separate "Estimated P&L" block that (confusingly)
  // reflected the actual exit price instead.
  function targetPnl(targetPrice: string): number | null {
    const entry = Number(calcInputs.entryPrice);
    const target = Number(targetPrice);
    const qty = Number(calcInputs.quantity);
    if (
      calcInputs.entryPrice === "" ||
      targetPrice === "" ||
      calcInputs.quantity === "" ||
      !Number.isFinite(entry) ||
      !Number.isFinite(target) ||
      !Number.isFinite(qty)
    ) {
      return null;
    }
    return calculatePnl({
      direction: calcInputs.direction as "LONG" | "SHORT",
      entryPrice: entry,
      exitPrice: target,
      quantity: qty,
      fees: Number(calcInputs.fees) || 0,
    });
  }

  const potentialLoss = useMemo(
    () => targetPnl(calcInputs.stopLoss),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calcInputs.stopLoss, calcInputs.entryPrice, calcInputs.quantity, calcInputs.fees, calcInputs.direction]
  );
  const potentialProfit = useMemo(
    () => targetPnl(calcInputs.takeProfit),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calcInputs.takeProfit, calcInputs.entryPrice, calcInputs.quantity, calcInputs.fees, calcInputs.direction]
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);

    const metadata =
      assetClass === "OPTIONS"
        ? {
            strike: formData.get("strike"),
            expiry: formData.get("expiry"),
            optionType: formData.get("optionType"),
          }
        : null;

    const payload = {
      id: initialValues?.id,
      assetClass,
      symbol: formData.get("symbol"),
      direction: formData.get("direction"),
      entryPrice: formData.get("entryPrice"),
      exitPrice: formData.get("exitPrice") || undefined,
      quantity: formData.get("quantity"),
      entryTime: formData.get("entryTime"),
      exitTime: formData.get("exitTime") || undefined,
      fees: formData.get("fees") || 0,
      stopLoss: formData.get("stopLoss") || undefined,
      takeProfit: formData.get("takeProfit") || undefined,
      notes: formData.get("notes") || undefined,
      preTradeMindset: formData.get("preTradeMindset") || undefined,
      inTradeMindset: formData.get("inTradeMindset") || undefined,
      primaryMistake: formData.get("primaryMistake") || undefined,
      psychologyNotes: formData.get("psychologyNotes") || undefined,
      setup: formData.get("setup") || undefined,
      strategyId: formData.get("strategyId") || undefined,
      tagIds: formData.getAll("tagIds"),
      metadata,
    };

    startTransition(async () => {
      const result: ActionResult = isEditing
        ? await updateTrade(payload)
        : await createTrade(payload);

      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      router.push(`/trades/${result.tradeId}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      {formError && (
        <div className="rounded-control border border-loss/40 bg-loss/10 px-4 py-3 text-sm text-loss">
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="assetClass">Asset Class</Label>
          <Select
            id="assetClass"
            name="assetClass"
            value={assetClass}
            onChange={(e) => setAssetClass(e.target.value as typeof assetClass)}
            error={fieldErrors.assetClass?.[0]}
          >
            <option value="STOCK">Stock</option>
            <option value="FOREX">Forex</option>
            <option value="CRYPTO">Crypto</option>
            <option value="OPTIONS">Options</option>
            <option value="FUTURES">Futures</option>
          </Select>
          <FieldError messages={fieldErrors.assetClass} />
        </div>

        <div>
          <Label htmlFor="direction">Direction</Label>
          <Select
            id="direction"
            name="direction"
            defaultValue={initialValues?.direction ?? "LONG"}
            onChange={(e) => updateCalc("direction", e.target.value)}
            error={fieldErrors.direction?.[0]}
          >
            <option value="LONG">Long</option>
            <option value="SHORT">Short</option>
          </Select>
          <FieldError messages={fieldErrors.direction} />
        </div>
      </div>

      <div>
        <Label htmlFor="symbol">Symbol</Label>
        <Input
          id="symbol"
          name="symbol"
          placeholder="e.g. AAPL, BTCUSD, EURUSD"
          defaultValue={initialValues?.symbol}
          error={fieldErrors.symbol?.[0]}
        />
        <FieldError messages={fieldErrors.symbol} />
      </div>

      {assetClass === "OPTIONS" && (
        <div className="grid grid-cols-1 gap-4 rounded-control border border-border bg-surface-elevated p-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="strike">Strike</Label>
            <Input
              id="strike"
              name="strike"
              type="number"
              step="any"
              defaultValue={initialValues?.metadata?.strike}
              error={fieldErrors.metadata?.[0]}
            />
          </div>
          <div>
            <Label htmlFor="expiry">Expiry</Label>
            <Input
              id="expiry"
              name="expiry"
              type="date"
              defaultValue={initialValues?.metadata?.expiry}
            />
          </div>
          <div>
            <Label htmlFor="optionType">Type</Label>
            <Select
              id="optionType"
              name="optionType"
              defaultValue={initialValues?.metadata?.optionType ?? "CALL"}
            >
              <option value="CALL">Call</option>
              <option value="PUT">Put</option>
            </Select>
          </div>
          <FieldError messages={fieldErrors.metadata} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="entryPrice">Entry Price</Label>
          <Input
            id="entryPrice"
            name="entryPrice"
            type="number"
            step="any"
            defaultValue={initialValues?.entryPrice}
            onChange={(e) => updateCalc("entryPrice", e.target.value)}
            error={fieldErrors.entryPrice?.[0]}
          />
          <FieldError messages={fieldErrors.entryPrice} />
        </div>
        <div>
          <Label htmlFor="exitPrice">Exit Price (optional)</Label>
          <Input
            id="exitPrice"
            name="exitPrice"
            type="number"
            step="any"
            defaultValue={initialValues?.exitPrice ?? ""}
            onChange={(e) => updateCalc("exitPrice", e.target.value)}
            error={fieldErrors.exitPrice?.[0]}
          />
          <FieldError messages={fieldErrors.exitPrice} />
        </div>
      </div>

      {estimatedPnl != null && (
        <div className="rounded-control border border-border bg-surface-elevated px-4 py-3">
          <p className="text-xs text-text-secondary">Estimated P&amp;L (entry → exit)</p>
          <p
            className={`font-numeric text-lg font-semibold ${
              estimatedPnl >= 0 ? "text-profit" : "text-loss"
            }`}
          >
            {formatCurrency(estimatedPnl, currency, { showPlusSign: true })}
          </p>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <Label>Entry Time *</Label>
          <Datetime12hInput
            name="entryTime"
            label="Entry Time"
            defaultValue={initialValues?.entryTime ?? nowForDatetimeLocal()}
            error={fieldErrors.entryTime?.[0]}
            required
          />
        </div>
        <div>
          <Label>Exit Time (optional)</Label>
          <Datetime12hInput
            name="exitTime"
            label="Exit Time"
            defaultValue={initialValues?.exitTime ?? ""}
            error={fieldErrors.exitTime?.[0]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="quantity">Quantity</Label>
          <Input
            id="quantity"
            name="quantity"
            type="number"
            step="any"
            defaultValue={initialValues?.quantity}
            onChange={(e) => updateCalc("quantity", e.target.value)}
            error={fieldErrors.quantity?.[0]}
          />
          <FieldError messages={fieldErrors.quantity} />
        </div>
        <div>
          <Label htmlFor="fees">Fees</Label>
          <Input
            id="fees"
            name="fees"
            type="number"
            step="any"
            defaultValue={initialValues?.fees ?? 0}
            onChange={(e) => updateCalc("fees", e.target.value)}
            error={fieldErrors.fees?.[0]}
          />
          <FieldError messages={fieldErrors.fees} />
        </div>
        <div>
          <Label htmlFor="stopLoss">Stop Loss (optional)</Label>
          <Input
            id="stopLoss"
            name="stopLoss"
            type="number"
            step="any"
            defaultValue={initialValues?.stopLoss ?? ""}
            onChange={(e) => updateCalc("stopLoss", e.target.value)}
          />
          {potentialLoss != null && (
            <p className="mt-1 text-xs font-medium text-loss">
              Potential loss at stop: {formatCurrency(potentialLoss, currency, { showPlusSign: true })}
            </p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="takeProfit">Take Profit (optional)</Label>
        <Input
          id="takeProfit"
          name="takeProfit"
          type="number"
          step="any"
          defaultValue={initialValues?.takeProfit ?? ""}
          onChange={(e) => updateCalc("takeProfit", e.target.value)}
        />
        {potentialProfit != null && (
          <p className="mt-1 text-xs font-medium text-profit">
            Potential profit at target: {formatCurrency(potentialProfit, currency, { showPlusSign: true })}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="setup">Setup</Label>
        <Select
          id="setup"
          name="setup"
          defaultValue={initialValues?.setup ?? ""}
          error={fieldErrors.setup?.[0]}
        >
          <option value="">Select a setup (optional)</option>
          {SETUP_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
        <p className="mt-1 text-xs text-text-secondary">
          The repeatable pattern you traded — pick the closest match. Use
          Notes below for the specific reasoning on this trade.
        </p>
        <FieldError messages={fieldErrors.setup} />
      </div>

      <div>
        <Label htmlFor="strategyId">Strategy</Label>
        <Select
          id="strategyId"
          name="strategyId"
          defaultValue={initialValues?.strategyId ?? ""}
          error={fieldErrors.strategyId?.[0]}
        >
          <option value="">No strategy</option>
          {allStrategies.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <p className="mt-1 text-xs text-text-secondary">
          Optional — link this trade to a strategy from your{" "}
          <a href="/strategies" className="underline hover:text-text-primary">
            playbook
          </a>{" "}
          to track its performance separately.
        </p>
        <FieldError messages={fieldErrors.strategyId} />
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          rows={4}
          placeholder="Reasoning, execution notes, what you saw..."
          defaultValue={initialValues?.notes ?? ""}
          error={fieldErrors.notes?.[0]}
        />
        <FieldError messages={fieldErrors.notes} />
      </div>

      <div className="space-y-4 rounded-card border border-border bg-surface p-4">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Trade Psychology</h3>
          <p className="mt-0.5 text-xs text-text-secondary">
            Technicals get you in the trade — this is what actually decides
            the outcome. Log it here while it&apos;s fresh.
          </p>
        </div>

        <div>
          <Label htmlFor="preTradeMindset">Before the trade</Label>
          <Select
            id="preTradeMindset"
            name="preTradeMindset"
            defaultValue={initialValues?.preTradeMindset ?? ""}
            error={fieldErrors.preTradeMindset?.[0]}
          >
            <option value="">Select how you felt (optional)</option>
            {PRE_TRADE_MINDSET_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <FieldError messages={fieldErrors.preTradeMindset} />
        </div>

        <div>
          <Label htmlFor="inTradeMindset">During the trade</Label>
          <Select
            id="inTradeMindset"
            name="inTradeMindset"
            defaultValue={initialValues?.inTradeMindset ?? ""}
            error={fieldErrors.inTradeMindset?.[0]}
          >
            <option value="">Select what happened (optional)</option>
            {IN_TRADE_MINDSET_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <FieldError messages={fieldErrors.inTradeMindset} />
        </div>

        <div>
          <Label htmlFor="primaryMistake">Mistake</Label>
          <Select
            id="primaryMistake"
            name="primaryMistake"
            defaultValue={initialValues?.primaryMistake ?? ""}
            error={fieldErrors.primaryMistake?.[0]}
          >
            <option value="">Select a mistake, if any (optional)</option>
            {MISTAKE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <FieldError messages={fieldErrors.primaryMistake} />
        </div>

        <div>
          <Label htmlFor="psychologyNotes">Psychology notes (optional)</Label>
          <Textarea
            id="psychologyNotes"
            name="psychologyNotes"
            rows={3}
            placeholder="Anything the options above don't cover — what you were thinking, what you'd do differently..."
            defaultValue={initialValues?.psychologyNotes ?? ""}
            error={fieldErrors.psychologyNotes?.[0]}
          />
          <FieldError messages={fieldErrors.psychologyNotes} />
        </div>

        <div>
          <Label>Tags (mistakes, lessons, emotions — multiple allowed)</Label>
          <TagPicker allTags={allTags} initialSelectedIds={initialValues?.tagIds ?? []} />
        </div>
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : isEditing ? "Save Changes" : "Add Trade"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
