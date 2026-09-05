"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { UploadCloud, CheckCircle2, XCircle, Download } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CSV_REQUIRED_COLUMNS,
  CSV_OPTIONAL_COLUMNS,
  CSV_SAMPLE,
} from "@/lib/validations/csv-import";
import { importTradesFromCsv, type ImportResult } from "@/app/(dashboard)/trades/import/actions";

function downloadSampleCsv() {
  const blob = new Blob([CSV_SAMPLE], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "tradediary-sample-import.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function ImportView() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [topError, setTopError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setTopError("Please choose a CSV file first.");
      return;
    }
    setTopError(null);
    setResult(null);

    const formData = new FormData();
    formData.set("file", selectedFile);

    startTransition(async () => {
      const res = await importTradesFromCsv(formData);
      if (!res.success) {
        setTopError(res.error ?? "Import failed. Please try again.");
        return;
      }
      setResult(res);
    });
  }

  return (
    <div className="space-y-6">
      {/* Documented format (Module 10 brief: "one clean, documented format") */}
      <div className="rounded-card border border-border bg-surface p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text-primary">
            Supported Format: Generic CSV (v1)
          </h2>
          <button
            type="button"
            onClick={downloadSampleCsv}
            className="flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            <Download size={14} />
            Download sample CSV
          </button>
        </div>

        <p className="mb-3 text-xs text-text-secondary">
          Only this one documented column layout is supported right now — a
          direct broker-specific importer (MT4/MT5, Zerodha, TradingView,
          etc.) is planned but not built yet. Export or reshape your
          broker's report into these columns first. Column order doesn't
          matter; column <em>names</em> (the header row) do.
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-text-secondary">
              Required
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CSV_REQUIRED_COLUMNS.map((c) => (
                <code
                  key={c}
                  className="rounded bg-surface-elevated px-1.5 py-0.5 text-xs text-text-primary"
                >
                  {c}
                </code>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-text-secondary">
              Optional
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CSV_OPTIONAL_COLUMNS.map((c) => (
                <code
                  key={c}
                  className="rounded bg-surface-elevated px-1.5 py-0.5 text-xs text-text-secondary"
                >
                  {c}
                </code>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs text-text-secondary">
          <code className="rounded bg-surface-elevated px-1 py-0.5">assetClass</code>{" "}
          must be one of STOCK, FOREX, CRYPTO, OPTIONS, FUTURES.{" "}
          <code className="rounded bg-surface-elevated px-1 py-0.5">direction</code>{" "}
          must be LONG or SHORT. Dates: <code className="rounded bg-surface-elevated px-1 py-0.5">YYYY-MM-DD HH:mm</code>{" "}
          (24-hour).
        </p>
      </div>

      {/* Upload form */}
      <form onSubmit={handleSubmit} className="rounded-card border border-border bg-surface p-5">
        {topError && (
          <div className="mb-4 rounded-control border border-loss/40 bg-loss/10 px-4 py-3 text-sm text-loss">
            {topError}
          </div>
        )}

        <label
          htmlFor="csv-file"
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-control border-2 border-dashed border-border bg-surface-elevated px-6 py-10 text-center transition-colors hover:border-primary/50"
          )}
        >
          <UploadCloud size={28} className="text-text-secondary" />
          <span className="text-sm font-medium text-text-primary">
            {selectedFile ? selectedFile.name : "Click to choose a CSV file"}
          </span>
          <span className="text-xs text-text-secondary">or drag one here</span>
          <input
            ref={fileInputRef}
            id="csv-file"
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
          />
        </label>

        <div className="mt-4 flex gap-3">
          <Button type="submit" disabled={isPending || !selectedFile}>
            {isPending ? "Importing..." : "Import Trades"}
          </Button>
          <Link href="/trades" className={buttonVariants("outline")}>
            Cancel
          </Link>
        </div>
      </form>

      {/* Results */}
      {result && (
        <div className="rounded-card border border-border bg-surface p-5">
          <h2 className="mb-4 text-sm font-semibold text-text-primary">Import Results</h2>

          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-control border border-border bg-surface-elevated p-3">
              <p className="text-xs text-text-secondary">Total Rows</p>
              <p className="font-numeric text-xl font-bold text-text-primary">{result.totalRows}</p>
            </div>
            <div className="rounded-control border border-profit/30 bg-profit/5 p-3">
              <p className="text-xs text-text-secondary">Imported</p>
              <p className="font-numeric text-xl font-bold text-profit">{result.successCount}</p>
            </div>
            <div className="rounded-control border border-loss/30 bg-loss/5 p-3">
              <p className="text-xs text-text-secondary">Failed</p>
              <p className="font-numeric text-xl font-bold text-loss">{result.failedCount}</p>
            </div>
            <div className="rounded-control border border-border bg-surface-elevated p-3">
              <p className="text-xs text-text-secondary">Duplicates Skipped</p>
              <p className="font-numeric text-xl font-bold text-text-primary">{result.duplicateCount}</p>
            </div>
          </div>

          {result.successCount > 0 && (
            <div className="mb-4 flex items-center gap-2 rounded-control border border-profit/30 bg-profit/5 px-4 py-3 text-sm text-profit">
              <CheckCircle2 size={16} />
              {result.successCount} trade{result.successCount === 1 ? "" : "s"} imported successfully.{" "}
              <Link href="/trades" className="underline">
                View them
              </Link>
              .
            </div>
          )}

          {result.errors.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium text-text-primary">
                <XCircle size={16} className="text-loss" />
                Row Details ({result.errors.length})
              </p>
              <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-control border border-border bg-surface-elevated p-3">
                {result.errors.map((e, i) => (
                  <p key={i} className="text-xs text-text-secondary">
                    <span className="font-mono font-medium text-text-primary">Row {e.row}:</span>{" "}
                    {e.message}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
