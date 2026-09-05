"use client";

import { useMemo, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getTrades } from "@/app/(dashboard)/trades/actions";
import type { TradeFilterInput } from "@/lib/validations/trade";
import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useMemo(() => {
    const timeout = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return debounced;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function TradeListView({ currency = "INR" }: { currency?: string }) {
  const router = useRouter();

  const [symbolInput, setSymbolInput] = useState("");
  const debouncedSymbol = useDebouncedValue(symbolInput, 350);

  const [assetClass, setAssetClass] = useState("");
  const [direction, setDirection] = useState("");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState<"entryTime" | "pnl">("entryTime");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const filters: Partial<TradeFilterInput> = {
    symbol: debouncedSymbol || undefined,
    assetClass: (assetClass || undefined) as TradeFilterInput["assetClass"],
    direction: (direction || undefined) as TradeFilterInput["direction"],
    status: (status || undefined) as TradeFilterInput["status"],
    sortBy,
    sortOrder,
    page,
    pageSize: PAGE_SIZE,
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["trades", filters],
    queryFn: () => getTrades(filters),
    placeholderData: keepPreviousData,
  });

  const exportCsvHref = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.symbol) params.set("symbol", filters.symbol);
    if (filters.assetClass) params.set("assetClass", filters.assetClass);
    if (filters.direction) params.set("direction", filters.direction);
    if (filters.status) params.set("status", filters.status);
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);
    return `/trades/export/csv?${params.toString()}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSymbol, assetClass, direction, status, sortBy, sortOrder]);

  function toggleSort(field: "entryTime" | "pnl") {
    if (sortBy === field) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setPage(1);
  }

  function resetToPage1<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setPage(1);
    };
  }

  const hasAnyFilter = Boolean(
    debouncedSymbol || assetClass || direction || status
  );

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-[220px] items-center gap-2 rounded-control border border-border bg-surface px-3 py-2 text-sm">
          <Search size={16} className="text-text-secondary" />
          <input
            value={symbolInput}
            onChange={(e) => {
              setSymbolInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search symbol..."
            className="w-full bg-transparent text-text-primary outline-none placeholder:text-text-secondary"
          />
        </div>

        <Select
          value={assetClass}
          onChange={(e) => resetToPage1(setAssetClass)(e.target.value)}
          className="w-auto"
        >
          <option value="">All assets</option>
          <option value="FOREX">Forex</option>
          <option value="CRYPTO">Crypto</option>
          <option value="STOCK">Stock</option>
          <option value="OPTIONS">Options</option>
          <option value="FUTURES">Futures</option>
        </Select>

        <Select
          value={direction}
          onChange={(e) => resetToPage1(setDirection)(e.target.value)}
          className="w-auto"
        >
          <option value="">All directions</option>
          <option value="LONG">Long</option>
          <option value="SHORT">Short</option>
        </Select>

        <Select
          value={status}
          onChange={(e) => resetToPage1(setStatus)(e.target.value)}
          className="w-auto"
        >
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="CLOSED">Closed</option>
        </Select>

        {hasAnyFilter && (
          <button
            onClick={() => {
              setSymbolInput("");
              setAssetClass("");
              setDirection("");
              setStatus("");
              setPage(1);
            }}
            className="text-sm text-text-secondary hover:text-text-primary"
          >
            Clear filters
          </button>
        )}

        <a
          href={exportCsvHref}
          className={buttonVariants("outline", "sm", "ml-auto")}
          // Native download link, not a fetch+blob — the browser handles
          // the download UI itself and the response is generated
          // server-side (app/(dashboard)/trades/export/csv/route.ts),
          // which is what actually respects the filters below: same
          // symbol/assetClass/direction/status/sort this table has active,
          // just unpaginated.
        >
          Export CSV
        </a>
      </div>

      {/* Table */}
      <div className="rounded-card border border-border bg-surface">
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-text-secondary">
              <th className="px-4 py-3 font-medium">Symbol</th>
              <th className="px-4 py-3 font-medium">Asset</th>
              <th className="px-4 py-3 font-medium">Direction</th>
              <th className="px-4 py-3 font-medium">
                <button
                  onClick={() => toggleSort("entryTime")}
                  className="flex items-center gap-1 hover:text-text-primary"
                >
                  Entry Time <ArrowUpDown size={12} />
                </button>
              </th>
              <th className="px-4 py-3 font-medium">Exit Time</th>
              <th className="px-4 py-3 font-medium">
                <button
                  onClick={() => toggleSort("pnl")}
                  className="flex items-center gap-1 hover:text-text-primary"
                >
                  P&L <ArrowUpDown size={12} />
                </button>
              </th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Tags</th>
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  <td colSpan={8} className="px-4 py-4">
                    <div className="h-4 w-full animate-pulse rounded bg-surface-elevated" />
                  </td>
                </tr>
              ))}

            {isError && !isLoading && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-loss">
                  Couldn&apos;t load trades. Try refreshing the page.
                </td>
              </tr>
            )}

            {!isLoading && !isError && data?.trades.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center">
                  <p className="text-text-secondary">
                    {hasAnyFilter
                      ? "No trades match these filters."
                      : "No trades yet."}
                  </p>
                  {!hasAnyFilter && (
                    <Link href="/trades/new" className={cn(buttonVariants(), "mt-4")}>
                      Add your first trade
                    </Link>
                  )}
                </td>
              </tr>
            )}

            {!isLoading &&
              !isError &&
              data?.trades.map((trade) => (
                <tr
                  key={trade.id}
                  onClick={() => router.push(`/trades/${trade.id}`)}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-surface-elevated"
                >
                  <td className="px-4 py-3 font-medium text-text-primary">
                    {trade.symbol}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="neutral">{trade.assetClass}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={trade.direction === "LONG" ? "profit" : "loss"}>
                      {trade.direction}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {formatDate(trade.entryTime)}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {trade.exitTime ? formatDate(trade.exitTime) : "—"}
                  </td>
                  <td
                    className={
                      "px-4 py-3 font-numeric " +
                      (trade.pnl == null
                        ? "text-text-secondary"
                        : trade.pnl >= 0
                        ? "text-profit"
                        : "text-loss")
                    }
                  >
                    {trade.pnl == null
                      ? "—"
                      : formatCurrency(trade.pnl, currency, { showPlusSign: true })}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={trade.status === "OPEN" ? "primary" : "neutral"}>
                      {trade.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1">
                      {trade.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag.id} dotColor={tag.color}>
                          {tag.name}
                        </Badge>
                      ))}
                      {trade.tags.length > 2 && (
                        <span className="text-xs text-text-secondary">
                          +{trade.tags.length - 2}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        </div>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-text-secondary">
          <span>
            Page {data.page} of {data.totalPages} · {data.total} trades
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
