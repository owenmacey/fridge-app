// The shape of a scanned receipt, in two steps.
//
// 1. receiptModelSchema: what the model must answer with. The OpenAI SDK
//    turns it into a strict JSON Schema, and the model is constrained to
//    produce exactly that shape. OpenAI's rules for this schema: every
//    field is required (use null for "unknown"), and no transforms.
//
// 2. parseReceipt(): checks that answer again with receiptResultSchema and
//    cleans it up (capitalized names, sensible dates) before the app uses it.
//
// Why check again when the model already follows the schema? The schema
// controls the SHAPE (a number is a number), not whether the values make
// sense: a date can be "2026-02-31" or next year, a quantity can be 0, and
// a name can be blank. It's also the boundary between "data from outside"
// and our app, so it's checked the same way form input is.

import { z } from "zod";
import { CATEGORIES } from "./catalog";
import { capitalizeFirst } from "./text";
import type { DateString } from "./dates";

// ---------------------------------------------------------------------------
// 1. What the model must return. The .describe() texts are sent to the
// model as part of the schema, so they double as instructions per field.

const receiptItemModelSchema = z.object({
  receiptText: z
    .string()
    .describe("The item line exactly as printed, e.g. 'GV WHL MLK 2%'."),
  name: z
    .string()
    .describe(
      "Plain-English product name a person would write on a shopping list, e.g. '2% milk'. Keep a brand only when it identifies the product, e.g. 'Kraft mac and cheese'.",
    ),
  quantity: z
    .number()
    .nullable()
    .describe("How many were bought, or the weight for items sold by weight. Null if not shown."),
  unit: z
    .string()
    .nullable()
    .describe("Unit for the quantity, e.g. 'kg', 'lb', 'pack', 'bag'. Null for single items."),
  category: z.enum(CATEGORIES),
  isFood: z
    .boolean()
    .describe("True for food and drinks. False for anything else, e.g. paper towels, deposits, bags."),
});

export const receiptModelSchema = z.object({
  storeName: z.string().nullable().describe("The store's name, or null if not shown."),
  purchaseDate: z
    .string()
    .nullable()
    .describe("Purchase date as YYYY-MM-DD, or null if not shown."),
  items: z.array(receiptItemModelSchema),
});

export type ReceiptModelOutput = z.infer<typeof receiptModelSchema>;

// ---------------------------------------------------------------------------
// 2. What the app uses. Two kinds of problem, handled differently:
//
// - Wrong SHAPE (a field missing, a category not on our list, text where a
//   number should be): something is badly wrong, so the scan fails.
// - Odd VALUE in an otherwise good answer (a date that doesn't exist, a
//   zero quantity, a blank name): that one value is dropped or blanked,
//   because the rest of the receipt is still useful and you review it all
//   before anything is saved.

/** Trims text; empty text becomes null. */
const optionalText = z
  .string()
  .nullable()
  .transform((text) => text?.trim() || null);

const receiptItemSchema = z.object({
  receiptText: z.string().trim(),
  name: z.string().trim().transform(capitalizeFirst),
  // A missing, zero or negative quantity becomes null (the app saves 1).
  quantity: z
    .number()
    .nullable()
    .transform((n) => (n !== null && Number.isFinite(n) && n > 0 ? n : null)),
  unit: optionalText,
  category: z.enum(CATEGORIES),
  isFood: z.boolean(),
});

const receiptResultSchema = z.object({
  storeName: optionalText,
  // An impossible date ("2026-02-31", "last Tuesday") becomes null.
  purchaseDate: z
    .string()
    .nullable()
    .transform((date) => (z.iso.date().safeParse(date).success ? date : null)),
  items: z.array(receiptItemSchema),
});

export type Receipt = z.output<typeof receiptResultSchema>;
export type ReceiptItem = Receipt["items"][number];

export type ParseReceiptResult =
  | { ok: true; receipt: Receipt }
  | {
      ok: false;
      /** Short, safe to show the user. */
      error: string;
      /** What exactly failed, for the server log. */
      detail?: string;
    };

/**
 * Validates and cleans the model's answer. `raw` is typed `unknown` on
 * purpose: until it passes this check, nothing about it is trusted.
 * `today` is passed in (not read from the clock) so tests can fix it.
 */
export function parseReceipt(raw: unknown, today: DateString): ParseReceiptResult {
  const result = receiptResultSchema.safeParse(raw);
  if (!result.success) {
    return {
      ok: false,
      error: "Couldn't read this receipt. Try again with a clearer photo.",
      detail: z.prettifyError(result.error),
    };
  }

  const { storeName, purchaseDate, items } = result.data;
  const named = items.filter((item) => item.name !== "");
  if (named.length === 0) {
    return { ok: false, error: "No items found. Make sure the whole receipt is in the photo." };
  }

  return {
    ok: true,
    receipt: {
      storeName,
      // YYYY-MM-DD strings sort like dates, so > works. A receipt from the
      // future is a misread; the review screen falls back to today.
      purchaseDate: purchaseDate !== null && purchaseDate > today ? null : purchaseDate,
      items: named,
    },
  };
}
