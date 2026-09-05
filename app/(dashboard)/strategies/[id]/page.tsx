export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { getStrategyById } from "@/lib/queries/strategies";
import { getStrategyBreakdown } from "@/lib/queries/analytics-breakdowns";
import { getUserCurrency } from "@/lib/queries/user";
import { StrategyDetailClient } from "@/components/strategies/strategy-detail-client";

export const metadata = {
  title: "Strategy — TradeDiary",
};

export default async function StrategyDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;

  const strategy = await getStrategyById(userId, params.id);
  if (!strategy) notFound();

  // Reuses Module 06's by-strategy breakdown (all-time, closed trades)
  // instead of a separate stats query — per the Module 09 constraint.
  const [breakdown, currency] = await Promise.all([
    getStrategyBreakdown(userId, "all"),
    getUserCurrency(userId),
  ]);
  const performance = breakdown.find((b) => b.strategyId === strategy.id) ?? null;

  return (
    <div className="max-w-3xl p-2">
      <StrategyDetailClient strategy={strategy} performance={performance} currency={currency} />
    </div>
  );
}
