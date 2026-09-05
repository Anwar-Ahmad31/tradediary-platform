"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  tradeFormSchema,
  updateTradeSchema,
  tradeFilterSchema,
  type TradeFilterInput,
} from "@/lib/validations/trade";
import { calculatePnl, deriveTradeStatus } from "@/lib/trade-calculations";
import {
  cloudinary,
  MAX_ATTACHMENT_BYTES,
  ALLOWED_ATTACHMENT_MIME_TYPES,
  attachmentTypeForMime,
} from "@/lib/cloudinary";

// NOTE: adjust this import to match wherever your Module 01 Auth.js config
// exports `auth()` from (commonly "@/auth" at the project root for Auth.js v5).
import { auth } from "@/auth";

export type ActionResult =
  | { success: true; tradeId: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

async function getUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHENTICATED");
  }
  return session.user.id;
}

export async function createTrade(
  input: unknown
): Promise<ActionResult> {
  const userId = await getUserId();

  const parsed = tradeFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const data = parsed.data;
  const pnl = calculatePnl({
    direction: data.direction,
    entryPrice: data.entryPrice,
    exitPrice: data.exitPrice,
    quantity: data.quantity,
    fees: data.fees,
  });
  const status = deriveTradeStatus(data.exitPrice, data.exitTime);

  // Ownership check for the optional foreign keys the client is allowed to
  // set on a trade — a strategy or tag id that doesn't belong to this user
  // is silently dropped rather than trusted, same spirit as every other
  // "never trust a client-supplied id blindly" check in this file.
  const [strategyOwned, ownedTags] = await Promise.all([
    data.strategyId
      ? prisma.strategy.findFirst({ where: { id: data.strategyId, userId }, select: { id: true } })
      : Promise.resolve(null),
    data.tagIds.length
      ? prisma.tag.findMany({ where: { id: { in: data.tagIds }, userId }, select: { id: true } })
      : Promise.resolve([]),
  ]);
  const safeStrategyId = data.strategyId && strategyOwned ? data.strategyId : null;
  const safeTagIds = ownedTags.map((t) => t.id);

  try {
    const trade = await prisma.$transaction(async (tx) => {
      const created = await tx.trade.create({
        data: {
          userId,
          assetClass: data.assetClass,
          symbol: data.symbol.toUpperCase(),
          direction: data.direction,
          entryPrice: data.entryPrice,
          exitPrice: data.exitPrice ?? null,
          quantity: data.quantity,
          entryTime: data.entryTime,
          exitTime: data.exitTime ?? null,
          status,
          pnl,
          fees: data.fees,
          stopLoss: data.stopLoss ?? null,
          takeProfit: data.takeProfit ?? null,
          notes: data.notes ?? null,
          preTradeMindset: data.preTradeMindset ?? null,
          inTradeMindset: data.inTradeMindset ?? null,
          primaryMistake: data.primaryMistake ?? null,
          psychologyNotes: data.psychologyNotes ?? null,
          setup: data.setup ?? null,
          source: "MANUAL",
          strategyId: safeStrategyId,
          metadata: data.metadata ?? undefined,
        },
      });

      if (safeTagIds.length) {
        await tx.tradeTag.createMany({
          data: safeTagIds.map((tagId) => ({ tradeId: created.id, tagId })),
        });
      }

      return created;
    });

    revalidatePath("/dashboard");
    revalidatePath("/trades");
    return { success: true, tradeId: trade.id };
  } catch (err) {
    console.error("createTrade failed:", err);
    return { success: false, error: "Could not save the trade. Please try again." };
  }
}

export async function updateTrade(
  input: unknown
): Promise<ActionResult> {
  const userId = await getUserId();

  const parsed = updateTradeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const data = parsed.data;

  // Ownership check — never trust the client-supplied id blindly.
  const existing = await prisma.trade.findUnique({
    where: { id: data.id },
    select: { userId: true },
  });
  if (!existing || existing.userId !== userId) {
    return { success: false, error: "Trade not found." };
  }

  const pnl = calculatePnl({
    direction: data.direction,
    entryPrice: data.entryPrice,
    exitPrice: data.exitPrice,
    quantity: data.quantity,
    fees: data.fees,
  });
  const status = deriveTradeStatus(data.exitPrice, data.exitTime);

  const [strategyOwned, ownedTags] = await Promise.all([
    data.strategyId
      ? prisma.strategy.findFirst({ where: { id: data.strategyId, userId }, select: { id: true } })
      : Promise.resolve(null),
    data.tagIds.length
      ? prisma.tag.findMany({ where: { id: { in: data.tagIds }, userId }, select: { id: true } })
      : Promise.resolve([]),
  ]);
  const safeStrategyId = data.strategyId && strategyOwned ? data.strategyId : null;
  const safeTagIds = ownedTags.map((t) => t.id);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.trade.update({
        where: { id: data.id },
        data: {
          assetClass: data.assetClass,
          symbol: data.symbol.toUpperCase(),
          direction: data.direction,
          entryPrice: data.entryPrice,
          exitPrice: data.exitPrice ?? null,
          quantity: data.quantity,
          entryTime: data.entryTime,
          exitTime: data.exitTime ?? null,
          status,
          pnl,
          fees: data.fees,
          stopLoss: data.stopLoss ?? null,
          takeProfit: data.takeProfit ?? null,
          notes: data.notes ?? null,
          preTradeMindset: data.preTradeMindset ?? null,
          inTradeMindset: data.inTradeMindset ?? null,
          primaryMistake: data.primaryMistake ?? null,
          psychologyNotes: data.psychologyNotes ?? null,
          setup: data.setup ?? null,
          strategyId: safeStrategyId,
          metadata: data.metadata ?? undefined,
        },
      });

      // Full replace, not a diff — simplest correct way to make the
      // TradeTag join table match exactly what was submitted, without
      // duplicating the Tag rows themselves.
      await tx.tradeTag.deleteMany({ where: { tradeId: data.id } });
      if (safeTagIds.length) {
        await tx.tradeTag.createMany({
          data: safeTagIds.map((tagId) => ({ tradeId: data.id, tagId })),
        });
      }
    });

    revalidatePath("/dashboard");
    revalidatePath("/trades");
    revalidatePath(`/trades/${data.id}`);
    return { success: true, tradeId: data.id };
  } catch (err) {
    console.error("updateTrade failed:", err);
    return { success: false, error: "Could not update the trade. Please try again." };
  }
}

export async function deleteTrade(tradeId: string): Promise<void> {
  const userId = await getUserId();

  const existing = await prisma.trade.findUnique({
    where: { id: tradeId },
    select: { userId: true },
  });
  if (!existing || existing.userId !== userId) {
    throw new Error("Trade not found.");
  }

  // TradeAttachment and TradeTag rows cascade-delete automatically
  // (onDelete: Cascade on both relations in schema.prisma).
  await prisma.trade.delete({ where: { id: tradeId } });

  revalidatePath("/dashboard");
  revalidatePath("/trades");
  redirect("/trades");
}

/** Helper for the edit page — fetches a single trade scoped to the owner. */
export async function getTradeById(tradeId: string) {
  const userId = await getUserId();

  const trade = await prisma.trade.findUnique({
    where: { id: tradeId },
    include: {
      attachments: { orderBy: { createdAt: "asc" } },
      tags: { include: { tag: true }, orderBy: { tag: { name: "asc" } } },
      strategy: { select: { id: true, name: true } },
    },
  });
  if (!trade || trade.userId !== userId) return null;

  return trade;
}

// --- Trade List (Module 03) ---------------------------------------------

export interface SerializedTrade {
  id: string;
  assetClass: string;
  symbol: string;
  direction: string;
  entryPrice: number;
  exitPrice: number | null;
  quantity: number;
  entryTime: string;
  exitTime: string | null;
  status: string;
  pnl: number | null;
  fees: number;
  tags: { id: string; name: string; color: string }[];
}

// Decimal fields (Prisma.Decimal) aren't directly serializable across the
// server-action -> client boundary, which matters here because this action
// is called from a Client Component via React Query. Convert to plain
// numbers/strings before returning.
function serializeTrade(t: {
  id: string;
  assetClass: string;
  symbol: string;
  direction: string;
  entryPrice: Prisma.Decimal;
  exitPrice: Prisma.Decimal | null;
  quantity: Prisma.Decimal;
  entryTime: Date;
  exitTime: Date | null;
  status: string;
  pnl: Prisma.Decimal | null;
  fees: Prisma.Decimal;
  tags: { tag: { id: string; name: string; color: string } }[];
}): SerializedTrade {
  return {
    id: t.id,
    assetClass: t.assetClass,
    symbol: t.symbol,
    direction: t.direction,
    entryPrice: Number(t.entryPrice),
    exitPrice: t.exitPrice != null ? Number(t.exitPrice) : null,
    quantity: Number(t.quantity),
    entryTime: t.entryTime.toISOString(),
    exitTime: t.exitTime ? t.exitTime.toISOString() : null,
    status: t.status,
    pnl: t.pnl != null ? Number(t.pnl) : null,
    fees: Number(t.fees),
    tags: t.tags.map((tt) => tt.tag),
  };
}

export interface TradeListResult {
  trades: SerializedTrade[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Shared by getTrades() and getTradesForExport() (Module 11) so both
 * apply identical filtering — an export must show exactly what the list
 * view currently shows, not a subtly different query. */
function buildTradeWhere(
  userId: string,
  filters: TradeFilterInput
): Prisma.TradeWhereInput {
  return {
    userId,
    ...(filters.assetClass ? { assetClass: filters.assetClass } : {}),
    ...(filters.direction ? { direction: filters.direction } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.symbol
      ? { symbol: { contains: filters.symbol, mode: "insensitive" } }
      : {}),
    ...(filters.dateFrom || filters.dateTo
      ? {
          entryTime: {
            ...(filters.dateFrom ? { gte: filters.dateFrom } : {}),
            ...(filters.dateTo ? { lte: filters.dateTo } : {}),
          },
        }
      : {}),
  };
}

function buildTradeOrderBy(filters: TradeFilterInput): Prisma.TradeOrderByWithRelationInput {
  return filters.sortBy === "pnl"
    ? { pnl: filters.sortOrder }
    : { entryTime: filters.sortOrder };
}

/**
 * Paginated, filtered, sorted trade list for the logged-in user.
 * Filtering/sorting/pagination all happen in the DB query (Prisma
 * where/orderBy/skip/take), not by loading everything and slicing in JS.
 */
export async function getTrades(
  rawFilters: Partial<TradeFilterInput>
): Promise<TradeListResult> {
  const userId = await getUserId();
  const filters = tradeFilterSchema.parse(rawFilters);

  const where = buildTradeWhere(userId, filters);
  const orderBy = buildTradeOrderBy(filters);

  const [rows, total] = await Promise.all([
    prisma.trade.findMany({
      where,
      orderBy,
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
      include: { tags: { include: { tag: true } } },
    }),
    prisma.trade.count({ where }),
  ]);

  return {
    trades: rows.map(serializeTrade),
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
}

// --- Export (Module 11) --------------------------------------------------

/**
 * Every trade matching the given filters, unpaginated — for CSV export.
 * Reuses buildTradeWhere/buildTradeOrderBy so "what you exported" always
 * matches "what the filtered list view showed", not a second, slightly
 * different query. Wider `select` than serializeTrade's SerializedTrade
 * (adds stopLoss/takeProfit/setup/notes/strategy/psychology fields) since
 * a CSV export is meant to be a complete record, not just what the list
 * table displays.
 */
export type ExportableTrade = Prisma.TradeGetPayload<{
  include: {
    tags: { include: { tag: true } };
    strategy: { select: { name: true } };
  };
}>;

export async function getTradesForExport(rawFilters: Partial<TradeFilterInput>) {
  const userId = await getUserId();
  const filters = tradeFilterSchema.parse(rawFilters);

  const where = buildTradeWhere(userId, filters);
  const orderBy = buildTradeOrderBy(filters);

  return prisma.trade.findMany({
    where,
    orderBy,
    include: {
      tags: { include: { tag: true }, orderBy: { tag: { name: "asc" } } },
      strategy: { select: { name: true } },
    },
  });
}

// --- Screenshot Upload (Module 07) ---------------------------------------

export type AttachmentActionResult =
  | { success: true }
  | { success: false; error: string };

/**
 * Uploads a file (image or PDF) to Cloudinary and links it to a trade via
 * a new TradeAttachment row. Takes FormData (not a plain object) because
 * this is a real file upload — Server Actions can receive a File inside
 * FormData directly from a <form action={...}> or a manually-built
 * FormData passed to the action from a Client Component.
 *
 * resource_type is picked deterministically from the mime type (raw for
 * PDFs, image for everything else) and that same mapping is reused in
 * deleteAttachment below via the stored `type` enum, so we never have to
 * guess which resource_type a given attachment was uploaded as.
 */
export async function uploadAttachment(
  tradeId: string,
  formData: FormData
): Promise<AttachmentActionResult> {
  const userId = await getUserId();

  const trade = await prisma.trade.findUnique({
    where: { id: tradeId },
    select: { userId: true },
  });
  if (!trade || trade.userId !== userId) {
    return { success: false, error: "Trade not found." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false, error: "No file provided." };
  }

  if (!ALLOWED_ATTACHMENT_MIME_TYPES.includes(file.type as any)) {
    return {
      success: false,
      error: "Only PNG, JPEG, WEBP images or PDF documents are allowed.",
    };
  }

  if (file.size > MAX_ATTACHMENT_BYTES) {
    return { success: false, error: "File is too large (max 5MB)." };
  }

  const attachmentType = attachmentTypeForMime(file.type);
  const resourceType = attachmentType === "DOCUMENT" ? "raw" : "image";

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;

    const result = await cloudinary.uploader.upload(dataUri, {
      folder: `tradediary/${userId}`,
      resource_type: resourceType,
    });

    await prisma.tradeAttachment.create({
      data: {
        tradeId,
        cloudinaryPublicId: result.public_id,
        url: result.secure_url,
        type: attachmentType,
      },
    });

    revalidatePath(`/trades/${tradeId}`);
    return { success: true };
  } catch (err) {
    console.error("uploadAttachment failed:", err);
    return {
      success: false,
      error: "Upload failed. Check your connection and try again.",
    };
  }
}

/**
 * Deletes an attachment from both Cloudinary and the DB. Ownership is
 * checked through the parent trade (attachments have no userId of their
 * own), so this never trusts a client-supplied id blindly.
 */
export async function deleteAttachment(
  attachmentId: string
): Promise<AttachmentActionResult> {
  const userId = await getUserId();

  const attachment = await prisma.tradeAttachment.findUnique({
    where: { id: attachmentId },
    include: { trade: { select: { id: true, userId: true } } },
  });

  if (!attachment || attachment.trade.userId !== userId) {
    return { success: false, error: "Attachment not found." };
  }

  const resourceType = attachment.type === "DOCUMENT" ? "raw" : "image";

  try {
    // Best-effort: if the Cloudinary asset is already gone (e.g. deleted
    // outside the app), don't let that block removing our DB row too.
    await cloudinary.uploader
      .destroy(attachment.cloudinaryPublicId, { resource_type: resourceType })
      .catch((err) => console.error("Cloudinary destroy failed (continuing):", err));

    await prisma.tradeAttachment.delete({ where: { id: attachmentId } });

    revalidatePath(`/trades/${attachment.trade.id}`);
    return { success: true };
  } catch (err) {
    console.error("deleteAttachment failed:", err);
    return { success: false, error: "Could not delete attachment. Try again." };
  }
}
