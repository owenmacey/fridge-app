import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import { deleteItem, editItem } from "@/app/items/actions";
import { ItemFields } from "@/app/items/item-fields";
import { SiteHeader, outlineButton, primaryButton } from "@/app/components/ui";
import type { Item } from "@/types/item";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

// Same pattern as the homepage: the shell is static, and everything that
// needs the request (params, cookies, the item from the database) streams in.
export default function EditItemPage({ params, searchParams }: Props) {
  return (
    <div className="mx-auto w-full max-w-[640px] px-4 pb-16 md:px-7">
      <SiteHeader />
      <h1 className="mt-2.5 mb-5 font-label text-[30px] leading-none font-bold tracking-wide md:mt-6">
        Edit item
      </h1>
      <Suspense fallback={<p className="text-muted">Loading item…</p>}>
        <EditItemForm params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditItemForm({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;

  const supabase = createClient(await cookies());

  const { data } = await supabase.from("items").select("*").eq("id", id).single();

  // notFound() renders Next.js's built-in 404 page and stops execution
  if (!data) notFound();

  const item = data as Item;

  // Bind the id now, on the server, so the actions receive it at submit time
  const editAction = editItem.bind(null, id);
  const deleteAction = deleteItem.bind(null, id);

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-expired-tint px-4 py-3 text-sm font-medium text-expired-ink">
          {error}
        </p>
      )}

      <form action={editAction} className="flex flex-col gap-6 rounded-[18px] bg-shelf p-5 md:p-6">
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
              ? "FIFO estimated this date. Change it if you know the real one."
              : "Leave it blank and FIFO estimates it from the name."
          }
        />

        <div className="flex flex-wrap gap-3">
          <button type="submit" className={primaryButton}>
            Save changes
          </button>
          <Link href="/" className={`${outlineButton} h-12`}>
            Cancel
          </Link>
          {/* formAction sends this button to a different action than the form's. */}
          <button
            formAction={deleteAction}
            formNoValidate
            className="ml-auto inline-flex h-12 items-center rounded-xl px-4 text-sm font-semibold text-expired-ink hover:bg-expired-tint"
          >
            Delete
          </button>
        </div>
      </form>
    </>
  );
}
