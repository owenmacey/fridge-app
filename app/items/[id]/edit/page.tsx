import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import { editItem } from "@/app/items/actions";
import { ItemFields } from "@/app/items/item-fields";
import type { Item } from "@/types/item";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

// Same pattern as the homepage: the shell is static, and everything that
// needs the request (params, cookies, the item from the database) streams in.
export default function EditItemPage({ params, searchParams }: Props) {
  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white px-6 py-4">
        <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900">
          ← Back
        </Link>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        <h1 className="text-lg font-semibold text-zinc-900 mb-6">Edit item</h1>
        <Suspense fallback={<p className="text-sm text-zinc-500">Loading item…</p>}>
          <EditItemForm params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function EditItemForm({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data } = await supabase
    .from("items")
    .select("*")
    .eq("id", id)
    .single();

  // notFound() renders Next.js's built-in 404 page and stops execution
  if (!data) notFound();

  const item = data as Item;

  // Bind the id now, on the server, so the action receives it at submit time
  const editAction = editItem.bind(null, id);

  return (
    <>
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <form action={editAction} className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-4">
        <ItemFields
          // Props of a Client Component are sent to the browser, so pass
          // only the fields the form needs, not the whole database row.
          defaults={{
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            category: item.category,
            expires_at: item.expires_at,
          }}
          expiryHint={
            item.expiry_estimated
              ? "This date is an estimate from typical shelf life. Change it to set the real date."
              : "Leave blank and we'll estimate it from the name."
          }
        />

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            Save changes
          </button>
          <Link
            href="/"
            className="rounded-lg border border-zinc-300 px-5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
