export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { getTradeById } from "@/app/(dashboard)/trades/actions";
import { TradeForm, type TradeFormValues } from "@/components/trades/trade-form";
import { DeleteTradeButton } from "@/components/trades/delete-trade-button";
import { auth } from "@/auth";
import { getUserCurrency } from "@/lib/queries/user";
import { getUserTags } from "@/lib/queries/tags";
import { getUserStrategies } from "@/lib/queries/strategies";

export const metadata = {
  title: "Edit Trade — TradeDiary",
};

// Converts a Date to the "YYYY-MM-DDTHH:mm" format <input type="datetime-local"> expects.
function toDatetimeLocal(date: Date | null): string {
  if (!date) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default async function EditTradePage({ params }: { params: { id: string } }) {
  const trade = await getTradeById(params.id);
  if (!trade) notFound();

  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const [currency, allTags, allStrategies] = await Promise.all([
    getUserCurrency(userId),
    getUserTags(userId),
    getUserStrategies(userId),
  ]);

  const metadata = trade.metadata as TradeFormValues["metadata"];

  const initialValues: TradeFormValues = {
    id: trade.id,
    assetClass: trade.assetClass,
    symbol: trade.symbol,
    direction: trade.direction,
    entryPrice: trade.entryPrice.toString(),
    exitPrice: trade.exitPrice?.toString() ?? null,
    quantity: trade.quantity.toString(),
    entryTime: toDatetimeLocal(trade.entryTime),
    exitTime: trade.exitTime ? toDatetimeLocal(trade.exitTime) : null,
    fees: trade.fees.toString(),
    stopLoss: trade.stopLoss?.toString() ?? null,
    takeProfit: trade.takeProfit?.toString() ?? null,
    notes: trade.notes,
    preTradeMindset: trade.preTradeMindset,
    inTradeMindset: trade.inTradeMindset,
    primaryMistake: trade.primaryMistake,
    psychologyNotes: trade.psychologyNotes,
    setup: trade.setup,
    strategyId: trade.strategyId,
    tagIds: trade.tags.map((t) => t.tag.id),
    metadata: metadata
      ? {
          strike: metadata.strike,
          expiry:
            typeof metadata.expiry === "string"
              ? metadata.expiry.slice(0, 10)
              : undefined,
          optionType: metadata.optionType,
        }
      : null,
  };

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-text-primary">Edit Trade</h1>
        <DeleteTradeButton tradeId={trade.id} />
      </div>
      <TradeForm
        initialValues={initialValues}
        currency={currency}
        allTags={allTags}
        allStrategies={allStrategies}
      />
    </div>
  );
}
