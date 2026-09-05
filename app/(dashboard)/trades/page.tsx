export const dynamic = "force-dynamic";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { TradeListView } from "@/components/trades/trade-list-view";
import { auth } from "@/auth";
import { getUserCurrency } from "@/lib/queries/user";

export default async function TradesPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const currency = await getUserCurrency(session.user.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            Trade Journal
          </h1>
          <p className="text-sm text-text-secondary">
            Every trade you&apos;ve logged, in one place.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/trades/import" className={buttonVariants("outline")}>
            Import CSV
          </Link>
          <Link href="/trades/new" className={buttonVariants()}>
            + New Trade
          </Link>
        </div>
      </div>

      <TradeListView currency={currency} />
    </div>
  );
}
