"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteTrade } from "@/app/(dashboard)/trades/actions";

/**
 * Delete button with an inline confirmation step (per Module 02 spec:
 * "not a bare instant delete"). Click once to arm, click again to confirm.
 */
export function DeleteTradeButton({ tradeId }: { tradeId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <Button variant="destructive" onClick={() => setConfirming(true)}>
        Delete Trade
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-control border border-loss/40 bg-loss/10 px-4 py-3">
      <span className="text-sm text-text-primary">Delete this trade permanently?</span>
      <Button
        variant="destructive"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            await deleteTrade(tradeId);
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
