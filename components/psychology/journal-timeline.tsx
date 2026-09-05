"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { JournalEntryForm } from "@/components/psychology/journal-entry-form";
import { deletePsychologyEntry } from "@/app/(dashboard)/psychology/actions";
import type { PsychologyEntry } from "@/lib/queries/psychology";

function formatDate(dateStr: string) {
  // Parsed as local, not UTC-shifted — dateStr is a plain "YYYY-MM-DD".
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function ratingTone(value: number): "profit" | "loss" | "neutral" {
  if (value >= 4) return "profit";
  if (value <= 2) return "loss";
  return "neutral";
}

export function JournalTimeline({ entries }: { entries: PsychologyEntry[] }) {
  const router = useRouter();
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete(id: string) {
    setDeletingId(id);
    startTransition(async () => {
      await deletePsychologyEntry(id);
      setDeletingId(null);
      setConfirmingDeleteId(null);
      router.refresh();
    });
  }

  if (entries.length === 0) {
    return (
      <div className="rounded-card border border-border bg-surface p-8 text-center">
        <p className="text-sm text-text-secondary">
          No past check-ins in this period yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => (
        <div key={entry.id} className="rounded-card border border-border bg-surface p-4">
          {editingDate === entry.date ? (
            <JournalEntryForm
              date={entry.date}
              initialEntry={entry}
              onSaved={() => {
                setEditingDate(null);
                router.refresh();
              }}
              onCancel={() => setEditingDate(null)}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-text-primary">
                    {formatDate(entry.date)}
                  </span>
                  <Badge tone={ratingTone(entry.moodRating)}>Mood {entry.moodRating}/5</Badge>
                  <Badge tone={ratingTone(entry.energyLevel)}>Energy {entry.energyLevel}/5</Badge>
                  <Badge tone={ratingTone(entry.disciplineScore)}>
                    Discipline {entry.disciplineScore}/5
                  </Badge>
                  {entry.sleepHours != null && (
                    <Badge tone="neutral">{entry.sleepHours}h sleep</Badge>
                  )}
                </div>

                {confirmingDeleteId === entry.id ? (
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-text-secondary">Delete?</span>
                    <button
                      onClick={() => handleDelete(entry.id)}
                      disabled={deletingId === entry.id}
                      className="rounded-control p-1.5 text-loss hover:bg-loss/10 disabled:opacity-50"
                      aria-label="Confirm delete"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      onClick={() => setConfirmingDeleteId(null)}
                      className="rounded-control p-1.5 text-text-secondary hover:bg-surface-elevated"
                      aria-label="Cancel delete"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditingDate(entry.date)}
                      className="rounded-control p-1.5 text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                      aria-label="Edit entry"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => setConfirmingDeleteId(entry.id)}
                      className="rounded-control p-1.5 text-text-secondary hover:bg-loss/10 hover:text-loss"
                      aria-label="Delete entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>

              {(entry.preMarketNotes || entry.reflection) && (
                <div className="mt-3 space-y-2 border-t border-border pt-3">
                  {entry.preMarketNotes && (
                    <p className="text-sm text-text-secondary">
                      <span className="font-medium text-text-primary">Pre-market: </span>
                      {entry.preMarketNotes}
                    </p>
                  )}
                  {entry.reflection && (
                    <p className="text-sm text-text-secondary">
                      <span className="font-medium text-text-primary">Reflection: </span>
                      {entry.reflection}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );
}
