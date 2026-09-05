"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { strategyFormSchema, updateStrategySchema } from "@/lib/validations/strategy";
import { auth } from "@/auth";

export type StrategyActionResult =
  | { success: true; strategyId: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

async function getUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHENTICATED");
  }
  return session.user.id;
}

export async function createStrategy(input: unknown): Promise<StrategyActionResult> {
  const userId = await getUserId();

  const parsed = strategyFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  try {
    const strategy = await prisma.strategy.create({
      data: {
        userId,
        name: parsed.data.name,
        description: parsed.data.description || null,
        rules: parsed.data.rules || null,
      },
    });

    revalidatePath("/strategies");
    return { success: true, strategyId: strategy.id };
  } catch (err) {
    console.error("createStrategy failed:", err);
    return { success: false, error: "Could not save the strategy. Please try again." };
  }
}

export async function updateStrategy(input: unknown): Promise<StrategyActionResult> {
  const userId = await getUserId();

  const parsed = updateStrategySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const existing = await prisma.strategy.findUnique({
    where: { id: parsed.data.id },
    select: { userId: true },
  });
  if (!existing || existing.userId !== userId) {
    return { success: false, error: "Strategy not found." };
  }

  try {
    await prisma.strategy.update({
      where: { id: parsed.data.id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        rules: parsed.data.rules || null,
      },
    });

    revalidatePath("/strategies");
    revalidatePath(`/strategies/${parsed.data.id}`);
    return { success: true, strategyId: parsed.data.id };
  } catch (err) {
    console.error("updateStrategy failed:", err);
    return { success: false, error: "Could not update the strategy. Please try again." };
  }
}

/**
 * Deletes a strategy. Trades linked to it are NOT deleted — `strategyId` is
 * set to null on those trades first (Module 09 constraint: never let this
 * cascade-delete trades). Both steps run in one transaction so a trade can
 * never be left pointing at a strategy that no longer exists.
 */
export async function deleteStrategy(strategyId: string): Promise<void> {
  const userId = await getUserId();

  const existing = await prisma.strategy.findUnique({
    where: { id: strategyId },
    select: { userId: true },
  });
  if (!existing || existing.userId !== userId) {
    throw new Error("Strategy not found.");
  }

  await prisma.$transaction([
    prisma.trade.updateMany({ where: { strategyId }, data: { strategyId: null } }),
    prisma.strategy.delete({ where: { id: strategyId } }),
  ]);

  revalidatePath("/strategies");
  revalidatePath("/trades");
  redirect("/strategies");
}
