"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { csvToObjects } from "@/lib/csv-parser";
import { validateCsvRow } from "@/lib/validations/csv-import";
import { calculatePnl, deriveTradeStatus } from "@/lib/trade-calculations";

async function getUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHENTICATED");
  }
  return session.user.id;
}

export interface ImportRowIssue {
  row: number; // 1-based, matching the CSV's data rows (header excluded)
  message: string;
}

export interface ImportResult {
  success: boolean;
  batchId?: string;
  totalRows: number;
  successCount: number;
  failedCount: number;
  duplicateCount: number;
  errors: ImportRowIssue[];
  /** Top-level failure - couldn't even start processing (bad file, etc). */
  error?: string;
}

const MAX_IMPORT_ROWS = 2000;

function emptyResult(error: string): ImportResult {
  return {
    success: false,
    totalRows: 0,
    successCount: 0,
    failedCount: 0,
    duplicateCount: 0,
    errors: [],
    error,
  };
}

/** Same duplicate heuristic Module 10's brief asks for: symbol + entryTime
 * + quantity. Normalizing quantity through Number() (rather than comparing
 * raw Decimal.toString() output) avoids false negatives from formatting
 * differences like "10" vs "10.00" meaning the same value. */
function duplicateKey(symbol: string, entryTime: Date, quantity: number): string {
  return `${symbol.toUpperCase()}|${entryTime.toISOString()}|${quantity}`;
}

/**
 * Bulk-imports trades from a CSV file (Module 10). Flow:
 *  1. Parse the file into row objects (lib/csv-parser.ts).
 *  2. Create an ImportBatch row (status PROCESSING) up front, so partial
 *     progress is always attributable to a specific import even if
 *     something fails partway through.
 *  3. Validate + insert each row one at a time via the same tradeFormSchema
 *     Module 02 already uses (lib/validations/csv-import.ts wraps it).
 *  4. Duplicate rows (same symbol/entryTime/quantity as an existing trade,
 *     or an earlier row in THIS SAME file) are skipped, not inserted and
 *     not counted as failures - tracked separately as `duplicateCount`.
 *  5. Update the batch's final counts/status once done.
 */
export async function importTradesFromCsv(formData: FormData): Promise<ImportResult> {
  const userId = await getUserId();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return emptyResult("Please choose a CSV file to upload.");
  }
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return emptyResult("Please upload a .csv file.");
  }

  let text: string;
  try {
    text = await file.text();
  } catch {
    return emptyResult("Could not read the file. Please try again.");
  }

  const rows = csvToObjects(text);
  if (rows.length === 0) {
    return emptyResult("The file has no data rows (check it has a header row plus at least one trade).");
  }
  if (rows.length > MAX_IMPORT_ROWS) {
    return emptyResult(`Too many rows (${rows.length}). Split into files of ${MAX_IMPORT_ROWS} or fewer.`);
  }

  const batch = await prisma.importBatch.create({
    data: {
      userId,
      fileName: file.name,
      brokerFormat: "generic-csv-v1",
      totalRows: rows.length,
      status: "PROCESSING",
    },
  });

  // Existing trades' dedup keys, fetched once up front rather than one
  // query per row - O(1) lookups against a Set for up to MAX_IMPORT_ROWS
  // rows instead of up to MAX_IMPORT_ROWS extra round trips to the DB.
  const existingTrades = await prisma.trade.findMany({
    where: { userId },
    select: { symbol: true, entryTime: true, quantity: true },
  });
  const seenKeys = new Set(
    existingTrades.map((t) => duplicateKey(t.symbol, t.entryTime, Number(t.quantity)))
  );

  const errors: ImportRowIssue[] = [];
  let successCount = 0;
  let failedCount = 0;
  let duplicateCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const rowNumber = i + 1;
    const validation = validateCsvRow(rows[i]);

    if (!validation.success) {
      failedCount++;
      for (const msg of validation.errors) {
        errors.push({ row: rowNumber, message: msg });
      }
      continue;
    }

    const data = validation.data;
    const key = duplicateKey(data.symbol, data.entryTime, data.quantity);
    if (seenKeys.has(key)) {
      duplicateCount++;
      errors.push({
        row: rowNumber,
        message: `Skipped - looks like a duplicate of an existing trade (same symbol, entry time, and quantity).`,
      });
      continue;
    }

    const pnl = calculatePnl({
      direction: data.direction,
      entryPrice: data.entryPrice,
      exitPrice: data.exitPrice,
      quantity: data.quantity,
      fees: data.fees,
    });
    const status = deriveTradeStatus(data.exitPrice, data.exitTime);

    try {
      await prisma.trade.create({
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
          source: "IMPORTED",
          importBatchId: batch.id,
        },
      });
      seenKeys.add(key); // catches duplicate rows within this same file too
      successCount++;
    } catch (err) {
      console.error(`CSV import row ${rowNumber} failed:`, err);
      failedCount++;
      errors.push({ row: rowNumber, message: "Could not save this trade — please check its values." });
    }
  }

  await prisma.importBatch.update({
    where: { id: batch.id },
    data: {
      successCount,
      failedCount,
      // A batch that processed at least one row without crashing is
      // COMPLETED even if every row failed validation/duplicated - that's
      // a batch full of bad data, not a system failure. FAILED is
      // reserved for the top-level bad-file cases handled above (which
      // never create a batch row at all).
      status: "COMPLETED",
    },
  });

  revalidatePath("/trades");
  revalidatePath("/dashboard");

  return {
    success: true,
    batchId: batch.id,
    totalRows: rows.length,
    successCount,
    failedCount,
    duplicateCount,
    errors,
  };
}
