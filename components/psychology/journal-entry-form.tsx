"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { upsertPsychologyEntry } from "@/app/(dashboard)/psychology/actions";
import type { PsychologyEntry } from "@/lib/queries/psychology";

const RATING_LABELS: Record<number, string> = {
  1: "Very Low",
  2: "Low",
  3: "Okay",
  4: "Good",
  5: "Great",
};

function RatingPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={cn(
              "flex h-9 flex-1 items-center justify-center rounded-control border text-sm font-medium transition-colors",
              value === n
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-surface text-text-secondary hover:bg-surface-elevated"
            )}
            aria-label={`${label}: ${n} (${RATING_LABELS[n]})`}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-text-secondary">{RATING_LABELS[value]}</p>
    </div>
  );
}

export function JournalEntryForm({
  date,
  initialEntry,
  onSaved,
  onCancel,
}: {
  /** "YYYY-MM-DD" — which day this check-in is for. */
  date: string;
  initialEntry?: PsychologyEntry | null;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [moodRating, setMoodRating] = useState(initialEntry?.moodRating ?? 3);
  const [energyLevel, setEnergyLevel] = useState(initialEntry?.energyLevel ?? 3);
  const [disciplineScore, setDisciplineScore] = useState(initialEntry?.disciplineScore ?? 3);
  const [sleepHours, setSleepHours] = useState(initialEntry?.sleepHours?.toString() ?? "");
  const [preMarketNotes, setPreMarketNotes] = useState(initialEntry?.preMarketNotes ?? "");
  const [reflection, setReflection] = useState(initialEntry?.reflection ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    startTransition(async () => {
      const result = await upsertPsychologyEntry({
        date,
        moodRating,
        energyLevel,
        disciplineScore,
        sleepHours: sleepHours || undefined,
        preMarketNotes: preMarketNotes || undefined,
        reflection: reflection || undefined,
      });
      if (!result.success) {
        setFormError(result.error);
        return;
      }
      if (onSaved) {
        onSaved();
      } else {
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <div className="rounded-control border border-loss/40 bg-loss/10 px-4 py-3 text-sm text-loss">
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <RatingPicker label="Mood" value={moodRating} onChange={setMoodRating} />
        <RatingPicker label="Energy" value={energyLevel} onChange={setEnergyLevel} />
        <RatingPicker
          label="Discipline (followed my rules)"
          value={disciplineScore}
          onChange={setDisciplineScore}
        />
      </div>

      <div className="max-w-[160px]">
        <Label htmlFor="sleepHours">Sleep (hours, optional)</Label>
        <Input
          id="sleepHours"
          type="number"
          step="0.5"
          min="0"
          max="24"
          value={sleepHours}
          onChange={(e) => setSleepHours(e.target.value)}
          placeholder="e.g. 7"
        />
      </div>

      <div>
        <Label htmlFor="preMarketNotes">Pre-market mindset</Label>
        <Textarea
          id="preMarketNotes"
          rows={2}
          value={preMarketNotes}
          onChange={(e) => setPreMarketNotes(e.target.value)}
          placeholder="How are you feeling going into today's session?"
        />
      </div>

      <div>
        <Label htmlFor="reflection">End-of-day reflection</Label>
        <Textarea
          id="reflection"
          rows={3}
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          placeholder="What went well? What would you do differently?"
        />
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : initialEntry ? "Save Changes" : "Save Check-in"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
