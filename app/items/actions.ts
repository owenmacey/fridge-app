"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { itemFormSchema } from "@/types/item";
import { addDays, toDateInTimeZone } from "@/lib/dates";
import { getCategory, resolveExpiry } from "@/lib/shelf-life";

// FormData gives us strings for every field. Convert empty strings to
// undefined so Zod's .optional() treats them as "not provided".
function extractFields(formData: FormData) {
  return {
    name: formData.get("name"),
    quantity: formData.get("quantity") || undefined,
    unit: formData.get("unit") || undefined,
    category: formData.get("category") || undefined,
    expires_at: formData.get("expires_at") || undefined,
  };
}

// Sends the user back to a page with a message shown in its red error box.
// redirect() works by throwing, so nothing after a call to this runs.
function failWith(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

// Validates and saves a new item. Returns an error message, or null when it
// worked, so each caller decides what the user sees next.
async function insertItem(formData: FormData): Promise<string | null> {
  const result = itemFormSchema.safeParse(extractFields(formData));
  if (!result.success) return result.error.issues[0].message;

  // Manually added items were bought "today", in the app's timezone.
  const expiry = resolveExpiry({
    submitted: result.data.expires_at,
    name: result.data.name,
    purchaseDate: toDateInTimeZone(new Date()),
  });

  const supabase = createClient(await cookies());
  const { error } = await supabase.from("items").insert({
    name: result.data.name,
    quantity: result.data.quantity ?? 1,
    unit: result.data.unit ?? null,
    // The form fills the category in as you type; this covers a blank one
    // (e.g. if JavaScript is off) using the same lookup.
    category: result.data.category ?? getCategory(result.data.name),
    expires_at: expiry.expiresAt,
    expiry_estimated: expiry.estimated,
    source: "manual",
    // user_id is intentionally omitted — Supabase fills it via DEFAULT auth.uid()
  });
  return error ? `Couldn't add item: ${error.message}` : null;
}

// The full-page form at /items/new (also what runs if JavaScript is off).
export async function addItem(formData: FormData) {
  const error = await insertItem(formData);
  if (error) failWith("/items/new", error);

  revalidatePath("/");
  redirect("/");
}

export type AddItemState = {
  error: string | null;
  /** Bumped on every successful add, so the popup knows to close and reset. */
  added: number;
};

// The "Add item" popup. Used with useActionState, so it gets the previous
// state first and returns the next one instead of changing page.
export async function addItemFromDialog(
  previous: AddItemState,
  formData: FormData,
): Promise<AddItemState> {
  const error = await insertItem(formData);
  if (error) return { error, added: previous.added };

  revalidatePath("/");
  return { error: null, added: previous.added + 1 };
}

// id is passed via .bind(null, item.id) in the form component, not from FormData
export async function editItem(id: string, formData: FormData) {
  const editPath = `/items/${id}/edit`;

  const result = itemFormSchema.safeParse(extractFields(formData));
  if (!result.success) failWith(editPath, result.error.issues[0].message);

  const supabase = createClient(await cookies());

  // Read the item's current values from the database rather than trusting
  // hidden form fields: we need them to tell whether the date was changed,
  // and its added_at is the purchase date if we have to estimate.
  const { data: current, error: readError } = await supabase
    .from("items")
    .select("expires_at, expiry_estimated, added_at")
    .eq("id", id)
    .single();
  if (readError || !current) failWith("/", "That item no longer exists.");

  const expiry = resolveExpiry({
    submitted: result.data.expires_at,
    name: result.data.name,
    purchaseDate: toDateInTimeZone(new Date(current.added_at)),
    previous: { expiresAt: current.expires_at, estimated: current.expiry_estimated },
  });

  const { error } = await supabase
    .from("items")
    .update({
      name: result.data.name,
      quantity: result.data.quantity ?? 1,
      unit: result.data.unit ?? null,
      category: result.data.category ?? getCategory(result.data.name),
      expires_at: expiry.expiresAt,
      expiry_estimated: expiry.estimated,
    })
    .eq("id", id);
  // RLS enforces ownership — .eq("id", id) alone is safe
  if (error) failWith(editPath, `Couldn't save changes: ${error.message}`);

  revalidatePath("/");
  redirect("/");
}

export async function deleteItem(id: string) {
  const supabase = createClient(await cookies());

  const { error } = await supabase.from("items").delete().eq("id", id);
  if (error) failWith("/", `Couldn't delete item: ${error.message}`);

  revalidatePath("/");
  redirect("/");
}

// The quick buttons on the homepage (Used, Tossed, Still good, Toss all).
// The page updates the screen straight away and these save in the
// background; revalidatePath sends the fresh page back in the same response.
// On failure they still redirect, to show the error.

// Marks an item as gone from the fridge. finished_at is what the waste
// record counts by week.
async function finishItem(id: string, status: "used" | "discarded") {
  const supabase = createClient(await cookies());

  const { error } = await supabase
    .from("items")
    .update({ status, finished_at: new Date().toISOString() })
    .eq("id", id);
  if (error) failWith("/", `Couldn't update item: ${error.message}`);

  revalidatePath("/");
}

export async function markAsUsed(id: string) {
  await finishItem(id, "used");
}

export async function tossItem(id: string) {
  await finishItem(id, "discarded");
}

// "Still good": the user checked an expired item and it's fine. Give it until
// tomorrow so it lands in Use first; they can edit the date for longer.
export async function keepItem(id: string) {
  const supabase = createClient(await cookies());
  const tomorrow = addDays(toDateInTimeZone(new Date()), 1);

  const { error } = await supabase
    .from("items")
    .update({ expires_at: tomorrow, expiry_estimated: false })
    .eq("id", id);
  if (error) failWith("/", `Couldn't update item: ${error.message}`);

  revalidatePath("/");
}

// "Toss all": the server works out which items are expired itself, using
// the same rule as the page (past their date), rather than trusting a list
// of ids sent from the browser.
export async function tossAllExpired() {
  const supabase = createClient(await cookies());
  const today = toDateInTimeZone(new Date());

  const { error } = await supabase
    .from("items")
    .update({ status: "discarded", finished_at: new Date().toISOString() })
    .eq("status", "active")
    .lt("expires_at", today);
  if (error) failWith("/", `Couldn't toss items: ${error.message}`);

  revalidatePath("/");
}
