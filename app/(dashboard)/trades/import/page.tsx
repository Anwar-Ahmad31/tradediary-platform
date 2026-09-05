export const dynamic = "force-dynamic";

import { ImportView } from "@/components/trades/import-view";

export const metadata = {
  title: "Import Trades — TradeDiary",
};

export default function ImportTradesPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Import Trades</h1>
        <p className="text-sm text-text-secondary">
          Bulk-import trades from a CSV file instead of entering them one by one.
        </p>
      </div>
      <ImportView />
    </div>
  );
}
