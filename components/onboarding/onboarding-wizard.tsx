"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { completeOnboardingSetup, skipOnboarding } from "@/app/(onboarding)/onboarding/actions";
import { TIMEZONE_OPTIONS, isKnownTimezone } from "@/lib/constants/timezones";

const CURRENCY_OPTIONS = ["INR", "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "SGD"];

function detectTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isKnownTimezone(tz) ? tz : "UTC";
  } catch {
    return "UTC";
  }
}

export function OnboardingWizard() {
  const [baseCurrency, setBaseCurrency] = useState("INR");
  const [startingBalance, setStartingBalance] = useState("");
  const [timezone, setTimezone] = useState(detectTimezone);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isSkipping, startSkipTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await completeOnboardingSetup({
        baseCurrency,
        startingBalance: startingBalance || 0,
        timezone,
      });
      // No `if (!result.success)` early return needed on the happy path —
      // completeOnboardingSetup() redirects server-side on success, so
      // this line only ever runs when it didn't.
      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-text-primary">
          Welcome to TradeDiary 👋
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Quick setup, then you're in — this takes about 30 seconds.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-control border border-loss/40 bg-loss/10 px-4 py-3 text-sm text-loss">
            {formError}
          </div>
        )}

        <div>
          <Label htmlFor="baseCurrency">Currency</Label>
          <Select
            id="baseCurrency"
            value={baseCurrency}
            onChange={(e) => setBaseCurrency(e.target.value)}
            error={fieldErrors.baseCurrency?.[0]}
          >
            {CURRENCY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <p className="mt-1 text-xs text-text-secondary">
            Used everywhere a P&amp;L or price is shown. You can change this
            later in Settings, but only until you log your first trade —
            changing it after that would relabel existing numbers without
            converting them.
          </p>
        </div>

        <div>
          <Label htmlFor="startingBalance">Starting account balance</Label>
          <Input
            id="startingBalance"
            type="number"
            step="any"
            min="0"
            placeholder="0"
            value={startingBalance}
            onChange={(e) => setStartingBalance(e.target.value)}
            error={fieldErrors.startingBalance?.[0]}
          />
          <p className="mt-1 text-xs text-text-secondary">
            Optional — used as the baseline for equity-curve and return-% calculations.
          </p>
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
          <p className="mt-1 text-xs text-text-secondary">
            Used for daily greetings and grouping trades by trading day.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" disabled={isPending} className="flex-1">
            {isPending ? "Saving..." : "Save & Add My First Trade"}
          </Button>
        </div>
      </form>

      <button
        type="button"
        disabled={isSkipping}
        onClick={() => startSkipTransition(() => skipOnboarding())}
        className="w-full text-center text-xs text-text-secondary hover:text-text-primary hover:underline disabled:opacity-50"
      >
        {isSkipping ? "Skipping..." : "Skip for now, take me to the dashboard"}
      </button>
    </div>
  );
}
