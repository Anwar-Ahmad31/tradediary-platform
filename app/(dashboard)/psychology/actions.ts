"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { psychologyEntrySchema } from "@/lib/validations/psychology";
import { auth } from "@/auth";

export type PsychologyActionResult =
  | { success: true; entryId: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

async function getUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHENTICATED");
  }
  return session.user.id;
}

/**
 * Creates or updates the logged-in user's journal entry for a given day.
 * One entry per (userId, date) — enforced by the DB unique constraint —
 * so this is a single upsert rather than the separate create/update calls
 * Trade/Tag/Strategy use, since there's no separate "id" the client needs
 * to track across visits to the same day.
 */
export async function upsertPsychologyEntry(input: unknown): Promise<PsychologyActionResult> {
  const userId = await getUserId();

  const parsed = psychologyEntrySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const data = parsed.data;

  try {
    const entry = await prisma.psychologyEntry.upsert({
      where: { userId_date: { userId, date: new Date(data.date) } },
      create: {
        userId,
        date: new Date(data.date),
        moodRating: data.moodRating,
        energyLevel: data.energyLevel,
        disciplineScore: data.disciplineScore,
        sleepHours: data.sleepHours ?? null,
        preMarketNotes: data.preMarketNotes || null,
        reflection: data.reflection || null,
      },
      update: {
        moodRating: data.moodRating,
        energyLevel: data.energyLevel,
        disciplineScore: data.disciplineScore,
        sleepHours: data.sleepHours ?? null,
        preMarketNotes: data.preMarketNotes || null,
        reflection: data.reflection || null,
      },
    });

    revalidatePath("/psychology");
    return { success: true, entryId: entry.id };
  } catch (err) {
    console.error("upsertPsychologyEntry failed:", err);
    return { success: false, error: "Could not save your check-in. Please try again." };
  }
}

export async function deletePsychologyEntry(entryId: string): Promise<PsychologyActionResult> {
  const userId = await getUserId();

  const entry = await prisma.psychologyEntry.findUnique({
    where: { id: entryId },
    select: { userId: true },
  });
  if (!entry || entry.userId !== userId) {
    return { success: false, error: "Entry not found." };
  }

  try {
    await prisma.psychologyEntry.delete({ where: { id: entryId } });
    revalidatePath("/psychology");
    return { success: true, entryId };
  } catch (err) {
    console.error("deletePsychologyEntry failed:", err);
    return { success: false, error: "Could not delete entry. Please try again." };
  }
}
