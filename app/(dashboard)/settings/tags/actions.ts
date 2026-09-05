"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { tagFormSchema, updateTagSchema } from "@/lib/validations/tag";
import { auth } from "@/auth";

export type TagActionResult =
  | { success: true; tagId: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

async function getUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHENTICATED");
  }
  return session.user.id;
}

/** True when a Prisma error is our `[userId, name]` unique constraint on Tag. */
function isDuplicateTagError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

export async function createTag(input: unknown): Promise<TagActionResult> {
  const userId = await getUserId();

  const parsed = tagFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  try {
    const tag = await prisma.tag.create({
      data: {
        userId,
        name: parsed.data.name,
        type: parsed.data.type,
        color: parsed.data.color,
      },
    });

    revalidatePath("/settings/tags");
    revalidatePath("/trades/new");
    return { success: true, tagId: tag.id };
  } catch (err) {
    if (isDuplicateTagError(err)) {
      return {
        success: false,
        error: "You already have a tag with that name.",
        fieldErrors: { name: ["Already in use"] },
      };
    }
    console.error("createTag failed:", err);
    return { success: false, error: "Could not create tag. Please try again." };
  }
}

export async function updateTag(input: unknown): Promise<TagActionResult> {
  const userId = await getUserId();

  const parsed = updateTagSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const existing = await prisma.tag.findUnique({
    where: { id: parsed.data.id },
    select: { userId: true },
  });
  if (!existing || existing.userId !== userId) {
    return { success: false, error: "Tag not found." };
  }

  try {
    await prisma.tag.update({
      where: { id: parsed.data.id },
      data: {
        name: parsed.data.name,
        type: parsed.data.type,
        color: parsed.data.color,
      },
    });

    revalidatePath("/settings/tags");
    return { success: true, tagId: parsed.data.id };
  } catch (err) {
    if (isDuplicateTagError(err)) {
      return {
        success: false,
        error: "You already have a tag with that name.",
        fieldErrors: { name: ["Already in use"] },
      };
    }
    console.error("updateTag failed:", err);
    return { success: false, error: "Could not update tag. Please try again." };
  }
}

/**
 * Deletes a tag. TradeTag join rows cascade-delete automatically
 * (onDelete: Cascade on Tag -> TradeTag in schema.prisma) — trades that
 * had this tag simply lose it, nothing else about them changes.
 */
export async function deleteTag(tagId: string): Promise<TagActionResult> {
  const userId = await getUserId();

  const tag = await prisma.tag.findUnique({
    where: { id: tagId },
    select: { userId: true },
  });
  if (!tag || tag.userId !== userId) {
    return { success: false, error: "Tag not found." };
  }

  try {
    await prisma.tag.delete({ where: { id: tagId } });

    revalidatePath("/settings/tags");
    revalidatePath("/trades");
    return { success: true, tagId };
  } catch (err) {
    console.error("deleteTag failed:", err);
    return { success: false, error: "Could not delete tag. Please try again." };
  }
}
