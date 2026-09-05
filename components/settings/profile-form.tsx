"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { updateProfile } from "@/app/(dashboard)/settings/profile/actions";
import { TIMEZONE_OPTIONS } from "@/lib/constants/timezones";

const CURRENCY_OPTIONS = ["INR", "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "SGD"];

export function ProfileForm({
  initialBaseCurrency,
  initialStartingBalance,
  initialTimezone,
  currencyLocked,
}: {
  initialBaseCurrency: string;
  initialStartingBalance: number;
  initialTimezone: string;
  /** True once the user has logged at least one trade — see actions.ts
   * for why baseCurrency stops being editable at that point. */
  currencyLocked: boolean;
}) {
  const router = useRouter();
  const [baseCurrency, setBaseCurrency] = useState(initialBaseCurrency);
  const [startingBalance, setStartingBalance] = useState(String(initialStartingBalance));
  const [timezone, setTimezone] = useState(initialTimezone);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setSaved(false);

    startTransition(async () => {
      const result = await updateProfile({
        baseCurrency: currencyLocked ? undefined : baseCurrency,
        startingBalance,
        timezone,
      });
      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <div className="rounded-control border border-loss/40 bg-loss/10 px-4 py-3 text-sm text-loss">
          {formError}
        </div>
      )}
      {saved && (
        <div className="rounded-control border border-profit/40 bg-profit/10 px-4 py-3 text-sm text-profit">
          Saved.
        </div>
      )}

      <div>
        <Label htmlFor="baseCurrency">Currency</Label>
        <Select
          id="baseCurrency"
          value={baseCurrency}
          onChange={(e) => setBaseCurrency(e.target.value)}
          disabled={currencyLocked}
          error={fieldErrors.baseCurrency?.[0]}
        >
          {CURRENCY_OPTIONS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <p className="mt-1 text-xs text-text-secondary">
          {currencyLocked
            ? "Locked once you've logged a trade — changing it now would relabel your existing P&L without converting it."
            : "Used everywhere a P&L or price is shown."}
        </p>
      </div>

      <div>
        <Label htmlFor="startingBalance">Starting account balance</Label>
        <Input
          id="startingBalance"
          type="number"
          step="any"
          min="0"
          value={startingBalance}
          onChange={(e) => setStartingBalance(e.target.value)}
          error={fieldErrors.startingBalance?.[0]}
        />
      </div>

      <div>
        <Label htmlFor="timezone">Timezone</Label>
        <Select
          id="timezone"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          error={fieldErrors.timezone?.[0]}
        >
          {TIMEZONE_OPTIONS.map((tz) => (
            <option key={tz.value} value={tz.value}>
              {tz.label}
            </option>
          ))}
        </Select>
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save Changes"}
      </Button>
    </form>
  );
}
