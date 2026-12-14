import { Suspense } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { logout } from "./login/actions";
import { addItem, deleteItem, markAsUsed } from "./items/actions";
import { ItemFields } from "./items/item-fields";
import type { Item } from "@/types/item";
import { toDateInTimeZone, type DateString } from "@/lib/dates";
import {
  countByStatus,
  formatExpiryLabel,
  getExpiryStatus,
  type ExpiryStatus,
} from "@/lib/expiry";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

// The page itself does no data access, so everything outside the <Suspense>
// boundaries (header title, add-item form) is prerendered into a static
// shell that loads instantly. The parts that depend on who is logged in or
// on the request (cookies, search params, the current time) stream in.
export default function Home({ searchParams }: Props) {
  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white px-6 py-4 flex items-center justify-between">
        <h1 className="font-semibold text-zinc-900">Fridge</h1>
        <Suspense fallback={null}>
          <UserMenu />
        </Suspense>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-8">
        <section>
          <h2 className="text-sm font-medium text-zinc-700 mb-3">Add item</h2>
          <Suspense fallback={null}>
            <FormError searchParams={searchParams} />
          </Suspense>
          <AddItemForm />
        </section>

        <Suspense fallback={<p className="py-10 text-center text-sm text-zinc-500">Loading your fridge…</p>}>
          <FridgeContents />
        </Suspense>
      </main>
    </div>
  );
}

async function UserMenu() {
  const supabase = createClient(await cookies());
  const { data: claims } = await supabase.auth.getClaims();

  return (
    <div className="flex items-center gap-4">
      <span className="text-sm text-zinc-500">{claims?.claims.email}</span>
      <form action={logout}>
        <button type="submit" className="text-sm text-zinc-500 hover:text-zinc-900">
          Log out
        </button>
      </form>
    </div>
  );
}

async function FormError({ searchParams }: Props) {
  const { error } = await searchParams;
  if (!error) return null;
  return <p className="mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
}

function AddItemForm() {
  return (
    <form action={addItem} className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-4">
      <ItemFields expiryHint="Leave blank and we'll estimate it from the name." />
      <button
        type="submit"
        className="self-end rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700"
      >
        Add item
      </button>
    </form>
  );
}

async function FridgeContents() {
  const supabase = createClient(await cookies());

  const { data, error } = await supabase
    .from("items")
    .select("*")
    .eq("status", "active")
    .order("expires_at", { ascending: true, nullsFirst: false });

  if (error) {
    return (
      <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
        Couldn&apos;t load your items: {error.message}
      </p>
    );
  }

  const items = (data ?? []) as Item[];

  // Read the clock exactly once, here at the edge, and pass the result down.
  // We're already past cookies(), so this runs per request, not at build time.
  const today = toDateInTimeZone(new Date());

  return (
    <>
      {items.length > 0 && <ExpirySummary items={items} today={today} />}

      <section>
        <h2 className="text-sm font-medium text-zinc-700 mb-3">
          In your fridge{items.length > 0 ? ` (${items.length})` : ""}
        </h2>

        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">
            Nothing here yet — add your first item above.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <ItemRow key={item.id} item={item} today={today} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

// Tailwind only generates CSS for class names it can find written out in full
// in the source, so these are complete strings, never built like `text-${color}-700`.
const STATUS_STYLES: Record<ExpiryStatus, { border: string; label: string; tile: string }> = {
  expired: { border: "border-l-red-500", label: "text-red-700", tile: "bg-red-50 text-red-800" },
  "use-soon": { border: "border-l-amber-500", label: "text-amber-700", tile: "bg-amber-50 text-amber-800" },
  fresh: { border: "border-l-green-500", label: "text-green-700", tile: "bg-green-50 text-green-800" },
  unknown: { border: "border-l-zinc-300", label: "text-zinc-500", tile: "bg-zinc-100 text-zinc-700" },
};

function ExpirySummary({ items, today }: { items: Item[]; today: DateString }) {
  const counts = countByStatus(items.map((item) => item.expires_at), today);
  const tiles: { status: ExpiryStatus; label: string }[] = [
    { status: "expired", label: "Expired" },
    { status: "use-soon", label: "Use soon" },
    { status: "fresh", label: "Fresh" },
  ];

  return (
    <section aria-label="Expiry summary">
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(({ status, label }) => (
          <div key={status} className={`rounded-lg px-4 py-3 ${STATUS_STYLES[status].tile}`}>
            <div className="text-2xl font-semibold">{counts[status]}</div>
            <div className="text-xs font-medium">{label}</div>
          </div>
        ))}
      </div>
      {counts.unknown > 0 && (
        <p className="mt-2 text-xs text-zinc-500">
          {counts.unknown} {counts.unknown === 1 ? "item has" : "items have"} no expiry date.
        </p>
      )}
    </section>
  );
}

function ItemRow({ item, today }: { item: Item; today: DateString }) {
  const status = getExpiryStatus(item.expires_at, today);
  const styles = STATUS_STYLES[status];
  const deleteAction = deleteItem.bind(null, item.id);
  const markUsedAction = markAsUsed.bind(null, item.id);

  return (
    <li
      className={`flex items-center gap-4 rounded-lg border border-zinc-200 border-l-4 ${styles.border} bg-white px-4 py-3`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="font-medium text-zinc-900">{item.name}</span>
          <span className="text-sm text-zinc-500">
            {item.quantity}
            {item.unit ? ` ${item.unit}` : ""}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
          <span className={`text-xs font-medium ${styles.label}`}>
            {formatExpiryLabel(item.expires_at, today)}
          </span>
          {item.expiry_estimated && (
            <span
              className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] text-zinc-600"
              title="Estimated from typical shelf life. Edit the item to set the real date."
            >
              estimated
            </span>
          )}
          {item.category && <span className="text-xs text-zinc-500">{item.category}</span>}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <a href={`/items/${item.id}/edit`} className="text-xs text-zinc-500 hover:text-zinc-900">
          Edit
        </a>
        <form action={markUsedAction}>
          <button type="submit" className="text-xs text-zinc-500 hover:text-zinc-900">
            Used
          </button>
        </form>
        <form action={deleteAction}>
          <button type="submit" className="text-xs text-red-500 hover:text-red-700">
            Delete
          </button>
        </form>
      </div>
    </li>
  );
}
