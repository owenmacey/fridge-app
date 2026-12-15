"use server";

// The server side of scanning a receipt, in two steps:
// 1. scanReceipt: the browser sends the (already shrunk) photo; this checks
//    who's asking and what they sent, asks the model to read it, validates
//    the answer, and sends back clean items. Nothing is saved yet.
// 2. saveReceiptItems: after the review screen, saves the ticked items.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import {
  APIConnectionError,
  APIConnectionTimeoutError,
  AuthenticationError,
  RateLimitError,
} from "openai";
import { createClient } from "@/utils/supabase/server";
import { readReceipt } from "@/lib/openai.server";
import { parseReceipt, type Receipt } from "@/lib/receipt-schema";
import { receiptSaveSchema, toItemInserts } from "@/lib/receipt-review";
import { MAX_UPLOAD_BYTES, UPLOAD_TYPES } from "@/lib/scan-limits";
import { toDateInTimeZone } from "@/lib/dates";

export type ScanState = {
  error: string | null;
  receipt: Receipt | null;
  /**
   * Today in the app's time zone, worked out here on the server like
   * everywhere else in the app, so the review screen's dates agree.
   */
  today: string | null;
};

const UNREADABLE = "Couldn't read this receipt. Try again with a clearer photo.";

/**
 * Called by the scan form through useActionState, so it receives the
 * previous state first and returns the next one instead of redirecting.
 */
export async function scanReceipt(_previous: ScanState, formData: FormData): Promise<ScanState> {
  // 1. Logged in? Server actions are public endpoints: anyone can send a
  // request to one, so it checks for itself rather than trusting the page.
  // Without this, a stranger could spend your OpenAI credit.
  const supabase = createClient(await cookies());
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return fail("Log in to scan receipts.");

  // 2. A real image of a sensible size? The browser checked already, but
  // the browser can be skipped, so check again.
  const photo = formData.get("receipt");
  if (!(photo instanceof File) || photo.size === 0) return fail("Choose a photo of a receipt.");
  if (!(UPLOAD_TYPES as readonly string[]).includes(photo.type)) {
    return fail("That file isn't a photo. Use a JPEG, PNG or WebP image.");
  }
  if (photo.size > MAX_UPLOAD_BYTES) return fail("That photo is too large.");

  // 3. Ask the model. Base64 turns the image bytes into plain text so they
  // can travel inside the JSON request.
  const base64 = Buffer.from(await photo.arrayBuffer()).toString("base64");

  let reading;
  try {
    reading = await readReceipt({ base64, mimeType: photo.type });
  } catch (error) {
    return fail(messageFor(error));
  }

  if (!reading.ok) {
    console.warn(`Receipt scan gave no answer (${reading.model}): ${reading.reason}`);
    return fail(UNREADABLE);
  }

  // 4. Validate and clean, with "today" in the app's time zone.
  const today = toDateInTimeZone(new Date());
  const parsed = parseReceipt(reading.output, today);
  if (!parsed.ok) {
    if (parsed.detail) console.warn(`Receipt scan failed validation:\n${parsed.detail}`);
    return fail(parsed.error);
  }

  return { error: null, receipt: parsed.receipt, today };
}

function fail(error: string): ScanState {
  return { error, receipt: null, today: null };
}

/**
 * Saves the items ticked on the review screen. Returns an error message
 * for the review screen to show, or goes home to the fridge on success.
 *
 * `input` is typed `unknown`: it arrives from the browser, so it's only
 * trusted after receiptSaveSchema has checked it.
 */
export async function saveReceiptItems(input: unknown): Promise<{ error: string }> {
  const supabase = createClient(await cookies());
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return { error: "Log in to add items." };

  const result = receiptSaveSchema.safeParse(input);
  if (!result.success) return { error: result.error.issues[0].message };

  // YYYY-MM-DD strings compare like dates.
  if (result.data.purchaseDate > toDateInTimeZone(new Date())) {
    return { error: "The purchase date can't be in the future." };
  }

  // One insert for all the rows: either every item is added or none is,
  // so a failure can't leave half a receipt in the fridge.
  // user_id is filled in by the database (DEFAULT auth.uid()), and RLS
  // only allows rows for the logged-in user.
  const { error } = await supabase.from("items").insert(toItemInserts(result.data));
  if (error) {
    console.error("Saving receipt items failed:", error);
    return { error: "Couldn't add the items. Try again." };
  }

  revalidatePath("/");
  // redirect() works by throwing, so it has to come after everything else,
  // and outside any try/catch.
  redirect("/");
}

/**
 * Turns a thrown error into something the user can act on. The details go
 * to the server log (Vercel's Logs tab), never to the browser: an error
 * message can contain things like account or request details.
 */
function messageFor(error: unknown): string {
  console.error("Receipt scan failed:", error);

  // Order matters: a timeout is a kind of connection error.
  if (error instanceof APIConnectionTimeoutError) return "The scan took too long. Try again.";
  if (error instanceof APIConnectionError) return "Couldn't reach the scanner. Try again in a moment.";
  if (error instanceof RateLimitError) return "Too many scans right now. Try again in a minute.";
  if (error instanceof AuthenticationError) return "Scanning isn't set up yet.";
  return "Something went wrong while scanning. Try again.";
}
