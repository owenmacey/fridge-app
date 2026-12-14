"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { itemFormSchema } from "@/types/item";
import { toDateInTimeZone } from "@/lib/dates";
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

export async function addItem(formData: FormData) {
  const result = itemFormSchema.safeParse(extractFields(formData));
  if (!result.success) failWith("/", result.error.issues[0].message);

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
  if (error) failWith("/", `Couldn't add item: ${error.message}`);

  revalidatePath("/");
  redirect("/");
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

export async function markAsUsed(id: string) {
  const supabase = createClient(await cookies());

  const { error } = await supabase.from("items").update({ status: "used" }).eq("id", id);
  if (error) failWith("/", `Couldn't update item: ${error.message}`);

  revalidatePath("/");
  redirect("/");
}
