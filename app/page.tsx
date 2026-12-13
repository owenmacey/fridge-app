import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { logout } from "./login/actions";
import { addItem, deleteItem, markAsUsed } from "./items/actions";
import type { Item } from "@/types/item";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const { error } = await searchParams;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data: claims } = await supabase.auth.getClaims();

  const { data } = await supabase
    .from("items")
    .select("*")
    .eq("status", "active")
    .order("expires_at", { ascending: true, nullsFirst: false });

  const items = (data ?? []) as Item[];

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white px-6 py-4 flex items-center justify-between">
        <h1 className="font-semibold text-zinc-900">Fridge</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-zinc-500">{claims?.claims.email}</span>
          <form action={logout}>
            <button type="submit" className="text-sm text-zinc-500 hover:text-zinc-900">
              Log out
            </button>
          </form>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-8">

        {/* Add item */}
        <section>
          <h2 className="text-sm font-medium text-zinc-700 mb-3">Add item</h2>
          {error && (
            <p className="mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
          )}
          <form action={addItem} className="flex flex-col gap-2">
            <div className="flex gap-2">
              <input
                name="name"
                placeholder="Name *"
                required
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
              <input
                name="quantity"
                type="number"
                min="0.1"
                step="any"
                placeholder="Qty"
                className="w-20 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
              <input
                name="unit"
                placeholder="Unit"
                className="w-24 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
            </div>
            <div className="flex gap-2">
              <input
                name="category"
                placeholder="Category"
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
              <input
                name="expires_at"
                type="date"
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
              >
                Add
              </button>
            </div>
          </form>
        </section>

        {/* Item list */}
        <section>
          <h2 className="text-sm font-medium text-zinc-700 mb-3">
            In your fridge{items.length > 0 ? ` (${items.length})` : ""}
          </h2>

          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-400">
              Nothing here yet — add your first item above.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {items.map((item) => {
                const deleteAction = deleteItem.bind(null, item.id);
                const markUsedAction = markAsUsed.bind(null, item.id);
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-4 rounded-lg border border-zinc-200 bg-white px-4 py-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium text-zinc-900">{item.name}</span>
                        <span className="text-sm text-zinc-500">
                          {item.quantity}{item.unit ? ` ${item.unit}` : ""}
                        </span>
                      </div>
                      <div className="flex gap-3 mt-0.5">
                        {item.category && (
                          <span className="text-xs text-zinc-400">{item.category}</span>
                        )}
                        {item.expires_at && (
                          <span className="text-xs text-zinc-400">
                            Expires {item.expires_at}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <a
                        href={`/items/${item.id}/edit`}
                        className="text-xs text-zinc-500 hover:text-zinc-900"
                      >
                        Edit
                      </a>
                      <form action={markUsedAction}>
                        <button
                          type="submit"
                          className="text-xs text-zinc-500 hover:text-zinc-900"
                        >
                          Used
                        </button>
                      </form>
                      <form action={deleteAction}>
                        <button
                          type="submit"
                          className="text-xs text-red-400 hover:text-red-600"
                        >
                          Delete
                        </button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
