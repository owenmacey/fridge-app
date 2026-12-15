// The review step between "the model read the receipt" and "items are in
// the fridge". Pure functions and schemas, shared by the review screen
// (browser) and the save action (server), and tested on their own.

import { z } from "zod";
import { CATEGORIES, type Category } from "./catalog";
import { capitalizeFirst } from "./text";
import { resolveExpiry, type ResolvedExpiry } from "./shelf-life";
import type { DateString } from "./dates";
import type { ReceiptItem } from "./receipt-schema";

/** One line on the review screen, as the user edits it. */
export type ReviewRow = {
  /** Stable id for React's list keys; rows can't be reordered. */
  key: string;
  checked: boolean;
  name: string;
  quantity: number | null;
  unit: string;
  category: Category;
  isFood: boolean;
  /** The line as printed, shown small under the name. */
  receiptText: string;
  /** A date the user picked. null means "use the estimate". */
  expiryOverride: DateString | null;
};

/** Scanned items -> review rows. Non-food starts unticked. */
export function toReviewRows(items: readonly ReceiptItem[]): ReviewRow[] {
  return items.map((item, index) => ({
    key: String(index),
    checked: item.isFood,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit ?? "",
    category: item.category,
    isFood: item.isFood,
    receiptText: item.receiptText,
    expiryOverride: null,
  }));
}

/**
 * The expiry a row will be saved with. The review screen shows this, and
 * the server computes it again the same way when saving.
 */
export function rowExpiry(
  row: Pick<ReviewRow, "name" | "expiryOverride">,
  purchaseDate: DateString,
): ResolvedExpiry {
  return resolveExpiry({
    submitted: row.expiryOverride ?? undefined,
    name: row.name,
    purchaseDate,
  });
}

// ---------------------------------------------------------------------------
// What the review screen sends to the server. Only ticked rows are sent,
// and `expiresAt` only when the user picked a date: the server decides
// what's estimated, so the browser can't mislabel a date.

const savedItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Every item needs a name.")
    .max(100, "A name is too long.")
    .transform(capitalizeFirst),
  quantity: z.number().positive("Quantities must be more than 0.").max(10_000).nullable(),
  unit: z
    .string()
    .trim()
    .max(30)
    .nullable()
    .transform((unit) => unit || null),
  category: z.enum(CATEGORIES, "Choose a category for every item."),
  expiresAt: z.iso.date("Enter a valid expiry date.").nullable(),
});

export const receiptSaveSchema = z.object({
  purchaseDate: z.iso.date("Enter a valid purchase date."),
  items: z
    .array(savedItemSchema)
    .min(1, "Tick at least one item to add.")
    .max(100, "That's more items than one receipt can hold."),
});

/** What the browser sends: the schema's input, before cleaning. */
export type ReceiptSave = z.input<typeof receiptSaveSchema>;
export type CleanReceiptSave = z.output<typeof receiptSaveSchema>;

/** The rows to insert into the items table. Pure, so it's tested directly. */
export function toItemInserts(save: CleanReceiptSave) {
  return save.items.map((item) => {
    const expiry = rowExpiry(
      { name: item.name, expiryOverride: item.expiresAt },
      save.purchaseDate,
    );
    return {
      name: item.name,
      quantity: item.quantity ?? 1,
      unit: item.unit,
      category: item.category,
      expires_at: expiry.expiresAt,
      expiry_estimated: expiry.estimated,
      source: "receipt" as const,
      // When it was bought, not when the receipt was scanned. Editing an
      // item later re-estimates from this. Noon in Toronto (-05:00) lands
      // on the same calendar day whether or not it's daylight saving time.
      added_at: `${save.purchaseDate}T12:00:00-05:00`,
    };
  });
}
