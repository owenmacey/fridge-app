import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import { editItem } from "@/app/items/actions";
import type { Item } from "@/types/item";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function EditItemPage({ params, searchParams }: Props) {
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
    <div className="min-h-screen bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white px-6 py-4">
        <a href="/" className="text-sm text-zinc-500 hover:text-zinc-900">
          ← Back
        </a>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        <h1 className="text-lg font-semibold text-zinc-900 mb-6">Edit item</h1>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        <form action={editAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="name" className="text-sm font-medium text-zinc-700">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              id="name"
              name="name"
              required
              defaultValue={item.name}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
            />
          </div>

          <div className="flex gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="quantity" className="text-sm font-medium text-zinc-700">
                Quantity
              </label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                min="0.1"
                step="any"
                defaultValue={item.quantity}
                className="w-28 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="unit" className="text-sm font-medium text-zinc-700">
                Unit
              </label>
              <input
                id="unit"
                name="unit"
                defaultValue={item.unit ?? ""}
                className="w-28 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="category" className="text-sm font-medium text-zinc-700">
              Category
            </label>
            <input
              id="category"
              name="category"
              defaultValue={item.category ?? ""}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="expires_at" className="text-sm font-medium text-zinc-700">
              Expiry date
            </label>
            <input
              id="expires_at"
              name="expires_at"
              type="date"
              defaultValue={item.expires_at ?? ""}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700"
            >
              Save changes
            </button>
            <a
              href="/"
              className="rounded-lg border border-zinc-300 px-5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Cancel
            </a>
          </div>
        </form>
      </main>
    </div>
  );
}
