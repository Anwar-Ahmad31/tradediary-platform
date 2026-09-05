export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DeleteTradeButton } from "@/components/trades/delete-trade-button";
import { getTradeById } from "@/app/(dashboard)/trades/actions";
import { auth } from "@/auth";
import { getUserCurrency } from "@/lib/queries/user";
import { formatCurrency } from "@/lib/currency";
import { setupLabel } from "@/lib/constants/trade-setups";
import {
  preTradeMindsetLabel,
  inTradeMindsetLabel,
  mistakeLabel,
} from "@/lib/constants/trade-psychology";
import { TradeAttachments } from "@/components/trades/trade-attachments";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="mt-1 font-numeric text-sm text-text-primary">{value}</p>
    </div>
  );
}

export default async function TradeDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const trade = await getTradeById(params.id);

  // Same 404 whether the trade doesn't exist or belongs to someone else -
  // no information leak either way.
  if (!trade) {
    notFound();
  }

  const session = await auth();
  if (!session?.user?.id) return null;
  const currency = await getUserCurrency(session.user.id);

  const metadata = trade.metadata as {
    strike?: number;
    expiry?: string;
    optionType?: "CALL" | "PUT";
  } | null;

  const pnl = trade.pnl != null ? Number(trade.pnl) : null;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-text-primary">
            {trade.symbol}
          </h1>
          <Badge tone="neutral">{trade.assetClass}</Badge>
          <Badge tone={trade.direction === "LONG" ? "profit" : "loss"}>
            {trade.direction}
          </Badge>
          <Badge tone={trade.status === "OPEN" ? "primary" : "neutral"}>
            {trade.status}
          </Badge>
          {trade.setup && <Badge tone="neutral">{setupLabel(trade.setup)}</Badge>}
          {trade.strategy && (
            <Link href={`/strategies/${trade.strategy.id}`}>
              <Badge tone="primary">{trade.strategy.name}</Badge>
            </Link>
          )}
        </div>
        <div className="flex gap-2">
          <Link href={`/trades/${trade.id}/edit`} className={buttonVariants("outline")}>
            <Pencil size={16} />
            Edit
          </Link>
          <DeleteTradeButton tradeId={trade.id} />
        </div>
      </div>

      <div className="rounded-card border border-border bg-surface p-6">
        <p className="text-xs text-text-secondary">Profit / Loss</p>
        <p
          className={
            "font-numeric text-3xl font-bold " +
            (pnl == null
              ? "text-text-secondary"
              : pnl >= 0
              ? "text-profit"
              : "text-loss")
          }
        >
          {pnl == null ? "Open" : formatCurrency(pnl, currency, { showPlusSign: true })}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-6 rounded-card border border-border bg-surface p-6 sm:grid-cols-3">
        <Field label="Entry Price" value={Number(trade.entryPrice)} />
        <Field
          label="Exit Price"
          value={trade.exitPrice != null ? Number(trade.exitPrice) : "—"}
        />
        <Field label="Quantity" value={Number(trade.quantity)} />
        <Field
          label="Entry Time"
          value={new Date(trade.entryTime).toLocaleString()}
        />
        <Field
          label="Exit Time"
          value={
            trade.exitTime ? new Date(trade.exitTime).toLocaleString() : "—"
          }
        />
        <Field label="Fees" value={formatCurrency(Number(trade.fees), currency)} />
        <Field
          label="Stop Loss"
          value={trade.stopLoss != null ? Number(trade.stopLoss) : "—"}
        />
        <Field
          label="Take Profit"
          value={trade.takeProfit != null ? Number(trade.takeProfit) : "—"}
        />
      </div>

      {trade.assetClass === "OPTIONS" && metadata && (
        <div className="grid grid-cols-2 gap-6 rounded-card border border-border bg-surface p-6 sm:grid-cols-3">
          <Field label="Strike" value={metadata.strike ?? "—"} />
          <Field
            label="Expiry"
            value={
              metadata.expiry
                ? new Date(metadata.expiry).toLocaleDateString()
                : "—"
            }
          />
          <Field label="Option Type" value={metadata.optionType ?? "—"} />
        </div>
      )}

      {trade.notes && (
        <div className="rounded-card border border-border bg-surface p-6">
          <p className="mb-2 text-xs text-text-secondary">Notes</p>
          <p className="whitespace-pre-wrap text-sm text-text-primary">
            {trade.notes}
          </p>
        </div>
      )}

      {(trade.preTradeMindset ||
        trade.inTradeMindset ||
        trade.primaryMistake ||
        trade.psychologyNotes ||
        trade.tags.length > 0) && (
        <div className="space-y-4 rounded-card border border-border bg-surface p-6">
          <p className="text-xs text-text-secondary">Trade Psychology</p>

          {(trade.preTradeMindset || trade.inTradeMindset || trade.primaryMistake) && (
            <div className="flex flex-wrap gap-1.5">
              {trade.preTradeMindset && (
                <Badge tone="neutral">Before: {preTradeMindsetLabel(trade.preTradeMindset)}</Badge>
              )}
              {trade.inTradeMindset && (
                <Badge tone="neutral">During: {inTradeMindsetLabel(trade.inTradeMindset)}</Badge>
              )}
              {trade.primaryMistake && trade.primaryMistake !== "NONE" && (
                <Badge tone="loss">Mistake: {mistakeLabel(trade.primaryMistake)}</Badge>
              )}
            </div>
          )}

          {trade.psychologyNotes && (
            <div>
              <p className="mb-1 text-xs font-medium text-text-primary">Psychology notes</p>
              <p className="whitespace-pre-wrap text-sm text-text-secondary">
                {trade.psychologyNotes}
              </p>
            </div>
          )}

          {trade.tags.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-medium text-text-primary">Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {trade.tags.map(({ tag }) => (
                  <Badge key={tag.id} dotColor={tag.color}>
                    {tag.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <TradeAttachments tradeId={trade.id} attachments={trade.attachments} />
    </div>
  );
}
