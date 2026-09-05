export const dynamic = "force-dynamic";

import { TradeForm } from "@/components/trades/trade-form";
import { auth } from "@/auth";
import { getUserCurrency } from "@/lib/queries/user";
import { getUserTags } from "@/lib/queries/tags";
import { getUserStrategies } from "@/lib/queries/strategies";

export const metadata = {
  title: "New Trade — TradeDiary",
};

export default async function NewTradePage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const [currency, allTags, allStrategies] = await Promise.all([
    getUserCurrency(userId),
    getUserTags(userId),
    getUserStrategies(userId),
  ]);

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-semibold text-text-primary">Add Trade</h1>
      <TradeForm currency={currency} allTags={allTags} allStrategies={allStrategies} />
    </div>
  );
}
