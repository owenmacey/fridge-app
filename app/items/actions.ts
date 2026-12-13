"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { itemFormSchema } from "@/types/item";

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

export async function addItem(formData: FormData) {
  const result = itemFormSchema.safeParse(extractFields(formData));

  if (!result.success) {
    const message = result.error.issues[0].message;
    redirect(`/?error=${encodeURIComponent(message)}`);
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  await supabase.from("items").insert({
    name: result.data.name,
    quantity: result.data.quantity ?? 1,
    unit: result.data.unit ?? null,
    category: result.data.category ?? null,
    expires_at: result.data.expires_at ?? null,
    source: "manual",
    // user_id is intentionally omitted — Supabase fills it via DEFAULT auth.uid()
  });

  revalidatePath("/");
  redirect("/");
}

// id is passed via .bind(null, item.id) in the form component, not from FormData
export async function editItem(id: string, formData: FormData) {
  const result = itemFormSchema.safeParse(extractFields(formData));

  if (!result.success) {
    const message = result.error.issues[0].message;
    redirect(`/items/${id}/edit?error=${encodeURIComponent(message)}`);
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  await supabase
    .from("items")
    .update({
      name: result.data.name,
      quantity: result.data.quantity ?? 1,
      unit: result.data.unit ?? null,
      category: result.data.category ?? null,
      expires_at: result.data.expires_at ?? null,
    })
    .eq("id", id);
  // RLS enforces ownership — .eq("id", id) alone is safe

  revalidatePath("/");
  redirect("/");
}

export async function deleteItem(id: string) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  await supabase.from("items").delete().eq("id", id);

  revalidatePath("/");
  redirect("/");
}

export async function markAsUsed(id: string) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  await supabase.from("items").update({ status: "used" }).eq("id", id);

  revalidatePath("/");
  redirect("/");
}
