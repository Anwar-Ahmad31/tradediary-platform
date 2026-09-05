import PDFDocument from "pdfkit";
import { formatCurrency } from "@/lib/currency";
import type { AnalyticsResult, AnalyticsDateRange } from "@/lib/queries/analytics";
import type { SymbolBreakdown } from "@/lib/queries/analytics-breakdowns";

const RANGE_LABELS: Record<AnalyticsDateRange, string> = {
  "30d": "Last 30 Days",
  "90d": "Last 90 Days",
  all: "All Time",
};

// pdfkit renders outside the browser, so it can't read app/globals.css's
// CSS variables — this is a small hardcoded subset of the same palette,
// kept close to the design tokens on purpose. Update both places together
// if the brand colors change.
const COLORS = {
  text: "#111827",
  muted: "#6b7280",
  border: "#e5e7eb",
  profit: "#16a34a",
  loss: "#dc2626",
};

export interface PerformanceReportInput {
  userName: string;
  currency: string;
  range: AnalyticsDateRange;
  /** Derived from analytics.equityCurve (range-scoped), not
   * lib/queries/dashboard.ts's getDashboardStats() — that function is
   * always all-time, which would silently mismatch a report labeled
   * "Period: Last 30 Days". Every number in this report comes from the
   * same range-scoped getAnalytics() call. */
  totalPnl: number | null;
  winRate: number | null;
  analytics: AnalyticsResult;
  topSymbols: SymbolBreakdown[];
}

function money(currency: string, value: number | null, signed = false): string {
  return value == null ? "—" : formatCurrency(value, currency, { showPlusSign: signed });
}

/**
 * Renders a one-page (usually) branded performance report to a Buffer.
 * Uses pdfkit's built-in Helvetica rather than the app's Inter/JetBrains
 * Mono webfonts — embedding custom font files in a serverless PDF
 * generator adds a real "font file missing at runtime" failure mode for
 * marginal visual benefit, so this trades a perfect brand match for
 * reliability. Chart images (e.g. the equity curve) are intentionally
 * left out of this pass in favor of clean tables — see
 * modules/11-reports-export.md for why.
 */
export function buildPerformanceReportPdf(input: PerformanceReportInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const left = doc.page.margins.left;
    const right = doc.page.width - doc.page.margins.right;

    function hr() {
      doc.strokeColor(COLORS.border).moveTo(left, doc.y).lineTo(right, doc.y).stroke();
      doc.moveDown(1);
    }

    // --- Header ---
    doc.fillColor(COLORS.text).font("Helvetica-Bold").fontSize(20).text("TradeDiary");
    doc.font("Helvetica").fontSize(12).fillColor(COLORS.muted).text("Performance Report");

    doc.moveDown(0.5);
    doc
      .fontSize(10)
      .fillColor(COLORS.muted)
      .text(`Trader: ${input.userName}`)
      .text(`Period: ${RANGE_LABELS[input.range]}`)
      .text(`Generated: ${new Date().toLocaleString()}`);

    doc.moveDown(1);
    hr();

    // --- Summary stat grid (2 columns) ---
    doc.font("Helvetica-Bold").fontSize(13).fillColor(COLORS.text).text("Summary");
    doc.moveDown(0.5);

    const stats: { label: string; value: string; tone?: "profit" | "loss" }[] = [
      {
        label: "Total P&L",
        value: money(input.currency, input.totalPnl, true),
        tone: (input.totalPnl ?? 0) >= 0 ? "profit" : "loss",
      },
      {
        label: "Win Rate",
        value: input.winRate != null ? `${input.winRate}%` : "—",
      },
      {
        label: "Closed Trades",
        value: `${input.analytics.stats.closedTradeCount}`,
      },
      {
        label: "Profit Factor",
        value: input.analytics.stats.profitFactorIsInfinite
          ? "\u221e" // same "∞" the app shows for wins-with-zero-losses, see Module 05 notes
          : input.analytics.stats.profitFactor != null
          ? input.analytics.stats.profitFactor.toFixed(2)
          : "—",
      },
      {
        label: "Expectancy / Trade",
        value: money(input.currency, input.analytics.stats.expectancy, true),
      },
      {
        label: "Max Drawdown",
        value: money(input.currency, input.analytics.stats.maxDrawdown),
        tone: "loss",
      },
      {
        label: "Avg R-Multiple",
        value:
          input.analytics.stats.avgRMultiple != null
            ? `${input.analytics.stats.avgRMultiple.toFixed(2)}R`
            : "—",
      },
    ];

    const colWidth = (right - left) / 2;
    let col = 0;
    let rowY = doc.y;
    const rowHeight = 38;

    for (const stat of stats) {
      const x = left + col * colWidth;
      doc.font("Helvetica").fontSize(9).fillColor(COLORS.muted).text(stat.label, x, rowY);
      doc
        .font("Helvetica-Bold")
        .fontSize(14)
        .fillColor(stat.tone === "profit" ? COLORS.profit : stat.tone === "loss" ? COLORS.loss : COLORS.text)
        .text(stat.value, x, rowY + 12);

      col += 1;
      if (col === 2) {
        col = 0;
        rowY += rowHeight;
      }
    }
    if (col !== 0) rowY += rowHeight;
    doc.y = rowY + 8;

    hr();

    // --- Top symbols table ---
    doc.font("Helvetica-Bold").fontSize(13).fillColor(COLORS.text).text("Top Symbols");
    doc.moveDown(0.5);

    if (input.topSymbols.length === 0) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(COLORS.muted)
        .text("No closed trades in this period.");
    } else {
      const colX = {
        symbol: left,
        trades: left + 180,
        winRate: left + 280,
        pnl: left + 380,
      };
      const tableTop = doc.y;
      doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.muted);
      doc.text("Symbol", colX.symbol, tableTop);
      doc.text("Trades", colX.trades, tableTop);
      doc.text("Win Rate", colX.winRate, tableTop);
      doc.text("P&L", colX.pnl, tableTop);

      let y = tableTop + 16;
      doc.font("Helvetica").fontSize(10);
      for (const row of input.topSymbols.slice(0, 15)) {
        doc.fillColor(COLORS.text).text(row.symbol, colX.symbol, y);
        doc.fillColor(COLORS.text).text(String(row.tradeCount), colX.trades, y);
        doc.fillColor(COLORS.text).text(`${row.winRate}%`, colX.winRate, y);
        doc
          .fillColor(row.pnl >= 0 ? COLORS.profit : COLORS.loss)
          .text(money(input.currency, row.pnl, true), colX.pnl, y);
        y += 18;
      }
      doc.y = y;

      if (input.topSymbols.length > 15) {
        doc
          .moveDown(0.5)
          .font("Helvetica-Oblique")
          .fontSize(8)
          .fillColor(COLORS.muted)
          .text(`+ ${input.topSymbols.length - 15} more symbol(s) not shown.`);
      }
    }

    doc.moveDown(2);
    doc
      .fontSize(8)
      .fillColor(COLORS.muted)
      .text(
        "Generated by TradeDiary for personal record-keeping. Not audited financial advice.",
        left,
        doc.y,
        { align: "center", width: right - left }
      );

    doc.end();
  });
}
