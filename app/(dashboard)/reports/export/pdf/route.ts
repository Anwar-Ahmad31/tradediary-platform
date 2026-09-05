import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getAnalytics, type AnalyticsDateRange } from "@/lib/queries/analytics";
import { getSymbolBreakdown } from "@/lib/queries/analytics-breakdowns";
import { getUserCurrency, getUserProfile } from "@/lib/queries/user";
import { getUserBilling, isPaidPlan } from "@/lib/queries/billing";
import { buildPerformanceReportPdf } from "@/lib/pdf-report";

function isValidRange(value: string | null): value is AnalyticsDateRange {
  return value === "30d" || value === "90d" || value === "all";
}

/**
 * GET /reports/export/pdf?range=30d|90d|all
 *
 * Reuses the exact same query functions the /analytics page already calls
 * (Module 05/06) — no new aggregation logic here, per the module brief.
 * Total P&L and Win Rate are derived from that same range-scoped
 * equity curve rather than lib/queries/dashboard.ts's getDashboardStats(),
 * which is always all-time — see lib/pdf-report.ts's PerformanceReportInput
 * comment for why mixing the two would misrepresent the report's stated
 * Period.
 *
 * Module 12 Pro gate: PDF export is the one Free-vs-Pro feature this
 * module locks down. Enforced here server-side (redirect to the billing
 * page with an explanatory query param), not just by hiding the button in
 * reports/page.tsx — hitting this URL directly as a Free user still can't
 * get a PDF out of it.
 */
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }
  const userId = session.user.id;

  const billing = await getUserBilling(userId);
  if (!isPaidPlan(billing.plan)) {
    return NextResponse.redirect(
      new URL("/settings/billing?feature=pdf-report", request.url)
    );
  }

  const rangeParam = request.nextUrl.searchParams.get("range");
  const range: AnalyticsDateRange = isValidRange(rangeParam) ? rangeParam : "30d";

  const [analytics, topSymbols, currency, profile] = await Promise.all([
    getAnalytics(userId, range),
    getSymbolBreakdown(userId, range),
    getUserCurrency(userId),
    getUserProfile(userId),
  ]);

  const totalPnl =
    analytics.equityCurve.length > 0
      ? analytics.equityCurve[analytics.equityCurve.length - 1].cumulativePnl
      : null;
  const winCount = analytics.equityCurve.filter((p) => p.tradePnl > 0).length;
  const winRate =
    analytics.stats.closedTradeCount > 0
      ? Number(((winCount / analytics.stats.closedTradeCount) * 100).toFixed(1))
      : null;

  const pdfBuffer = await buildPerformanceReportPdf({
    userName: profile.name,
    currency,
    range,
    totalPnl,
    winRate,
    analytics,
    topSymbols,
  });

  const today = new Date().toISOString().slice(0, 10);

  return new Response(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="tradediary-report-${today}.pdf"`,
    },
  });
}
