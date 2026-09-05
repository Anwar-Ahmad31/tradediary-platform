export const dynamic = "force-dynamic";

import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { auth } from "@/auth";
import { getUserStrategies } from "@/lib/queries/strategies";

export const metadata = {
  title: "Strategies — TradeDiary",
};

export default async function StrategiesPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const strategies = await getUserStrategies(session.user.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Strategy Playbook</h1>
          <p className="text-sm text-text-secondary">
            Define your setups&apos; rules and see how each one actually performs.
          </p>
        </div>
        <Link href="/strategies/new" className={buttonVariants()}>
          <Plus size={16} />
          New Strategy
        </Link>
      </div>

      {strategies.length === 0 ? (
        <div className="rounded-card border border-border bg-surface p-8 text-center">
          <p className="text-sm text-text-secondary">
            No strategies yet. Create one to start tracking rule-based
            performance separately from one-off trades.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {strategies.map((s) => (
            <Link
              key={s.id}
              href={`/strategies/${s.id}`}
              className="rounded-card border border-border bg-surface p-5 transition-colors hover:bg-surface-elevated"
            >
              <p className="font-medium text-text-primary">{s.name}</p>
              {s.description && (
                <p className="mt-1 line-clamp-2 text-sm text-text-secondary">
                  {s.description}
                </p>
              )}
              <p className="mt-3 text-xs text-text-secondary">
                {s.tradeCount} {s.tradeCount === 1 ? "trade" : "trades"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
