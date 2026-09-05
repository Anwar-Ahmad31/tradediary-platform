"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteStrategy } from "@/app/(dashboard)/strategies/actions";

/**
 * Delete button with an inline confirmation step, same pattern as
 * DeleteTradeButton (Module 02): click once to arm, click again to
 * confirm. Deleting a strategy never deletes its trades — see
 * deleteStrategy() for how linked trades are unlinked (strategyId set to
 * null) before the strategy row itself is removed.
 */
export function DeleteStrategyButton({ strategyId }: { strategyId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <Button variant="destructive" onClick={() => setConfirming(true)}>
        Delete Strategy
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-control border border-loss/40 bg-loss/10 px-4 py-3">
      <span className="text-sm text-text-primary">
        Delete this strategy? Linked trades keep their history — they&apos;ll
        just show &quot;No Strategy&quot;.
      </span>
      <Button
        variant="destructive"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            await deleteStrategy(strategyId);
          })
        }
      >
        {isPending ? "Deleting..." : "Yes, delete"}
      </Button>
      <Button variant="outline" onClick={() => setConfirming(false)}>
        Cancel
      </Button>
    </div>
  );
}
