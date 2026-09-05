"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createStrategy, updateStrategy } from "@/app/(dashboard)/strategies/actions";
import type { StrategyDetail } from "@/lib/queries/strategies";

export function StrategyForm({
  initialValues,
  onSaved,
  onCancel,
}: {
  initialValues?: StrategyDetail;
  /** When provided, called with the saved strategy's id instead of
   * redirecting — lets the detail page swap back to view mode in place
   * rather than navigating away and losing scroll position. */
  onSaved?: (strategyId: string) => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialValues?.id);

  const [name, setName] = useState(initialValues?.name ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [rules, setRules] = useState(initialValues?.rules ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const payload = {
      id: initialValues?.id,
      name,
      description: description || undefined,
      rules: rules || undefined,
    };

    startTransition(async () => {
      const result = isEditing ? await updateStrategy(payload) : await createStrategy(payload);
      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      if (onSaved) {
        onSaved(result.strategyId);
      } else {
        router.push(`/strategies/${result.strategyId}`);
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      {formError && (
        <div className="rounded-control border border-loss/40 bg-loss/10 px-4 py-3 text-sm text-loss">
          {formError}
        </div>
      )}

      <div>
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Opening Range Breakout"
          error={fieldErrors.name?.[0]}
        />
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this strategy, in a sentence or two?"
          error={fieldErrors.description?.[0]}
        />
      </div>

      <div>
        <Label htmlFor="rules">Rules</Label>
        <Textarea
          id="rules"
          rows={6}
          value={rules}
          onChange={(e) => setRules(e.target.value)}
          placeholder={"One rule per line, e.g.\nOnly trade the first hour\nStop loss below the range low"}
          error={fieldErrors.rules?.[0]}
        />
        <p className="mt-1 text-xs text-text-secondary">
          One rule per line — shown as a checklist on the strategy page.
        </p>
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isPending || !name.trim()}>
          {isPending ? "Saving..." : isEditing ? "Save Changes" : "Create Strategy"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => (onCancel ? onCancel() : router.back())}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
