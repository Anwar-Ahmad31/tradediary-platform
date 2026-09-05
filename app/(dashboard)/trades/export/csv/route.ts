import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { getTradesForExport, type ExportableTrade } from "@/app/(dashboard)/trades/actions";
import type { TradeFilterInput } from "@/lib/validations/trade";
import { buildCsv } from "@/lib/csv-export";
import { setupLabel } from "@/lib/constants/trade-setups";
import {
  preTradeMindsetLabel,
  inTradeMindsetLabel,
  mistakeLabel,
} from "@/lib/constants/trade-psychology";

const CSV_HEADERS = [
  "Symbol",
  "Asset Class",
  "Direction",
  "Status",
  "Entry Price",
  "Exit Price",
  "Quantity",
  "Entry Time",
  "Exit Time",
  "Fees",
  "P&L",
  "Stop Loss",
  "Take Profit",
  "Setup",
  "Strategy",
  "Tags",
  "Pre-Trade Mindset",
  "In-Trade Mindset",
  "Primary Mistake",
  "Notes",
];

function toRow(t: ExportableTrade): (string | number | null)[] {
  return [
    t.symbol,
    t.assetClass,
    t.direction,
    t.status,
    Number(t.entryPrice),
    t.exitPrice != null ? Number(t.exitPrice) : null,
    Number(t.quantity),
    t.entryTime.toISOString(),
    t.exitTime ? t.exitTime.toISOString() : null,
    Number(t.fees),
    t.pnl != null ? Number(t.pnl) : null,
    t.stopLoss != null ? Number(t.stopLoss) : null,
    t.takeProfit != null ? Number(t.takeProfit) : null,
    setupLabel(t.setup),
    t.strategy?.name ?? "",
    t.tags.map((tt) => tt.tag.name).join("; "),
    preTradeMindsetLabel(t.preTradeMindset),
    inTradeMindsetLabel(t.inTradeMindset),
    mistakeLabel(t.primaryMistake),
    t.notes ?? "",
  ];
}

/**
 * GET /trades/export/csv?symbol=&assetClass=&direction=&status=&sortBy=&sortOrder=
 *
 * Numeric columns (price/quantity/fees/pnl) are exported as plain,
 * unformatted numbers — not `formatCurrency()`'s grouped/symbol'd strings
 * — specifically so Excel/Google Sheets can sum, chart, and sort them
 * natively (a "₹1,23,456.78" string can't be summed). The user's
 * currency isn't per-row, so it's noted once as a comment-style header
 * line instead of repeated on every row.
 */
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const filters: Partial<TradeFilterInput> = {
    symbol: params.get("symbol") ?? undefined,
    assetClass: (params.get("assetClass") || undefined) as TradeFilterInput["assetClass"],
    direction: (params.get("direction") || undefined) as TradeFilterInput["direction"],
    status: (params.get("status") || undefined) as TradeFilterInput["status"],
    sortBy: (params.get("sortBy") || undefined) as TradeFilterInput["sortBy"],
    sortOrder: (params.get("sortOrder") || undefined) as TradeFilterInput["sortOrder"],
  };

  const trades = await getTradesForExport(filters);

  const csv = buildCsv(CSV_HEADERS, trades.map(toRow));
  const today = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tradediary-export-${today}.csv"`,
    },
  });
}
