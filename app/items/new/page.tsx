import { Suspense } from "react";
import Link from "next/link";
import { addItem } from "@/app/items/actions";
import { ItemFields } from "@/app/items/item-fields";
import { getPastNames } from "@/app/items/past-names";
import { SiteHeader, outlineButton, primaryButton } from "@/app/components/ui";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default function NewItemPage({ searchParams }: Props) {
  return (
    <div className="mx-auto w-full max-w-[640px] px-4 pb-16 md:px-7">
      <SiteHeader />
      <h1 className="mt-2.5 mb-5 font-label text-[30px] leading-none font-bold tracking-wide md:mt-6">
        Add item
      </h1>

      <Suspense fallback={null}>
        <FormError searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<NewItemForm />}>
        <NewItemFormWithHistory />
      </Suspense>
    </div>
  );
}

async function NewItemFormWithHistory() {
  return <NewItemForm pastNames={await getPastNames()} />;
}

function NewItemForm({ pastNames }: { pastNames?: string[] }) {
  return (
    <form action={addItem} className="flex flex-col gap-6 rounded-[18px] bg-shelf p-5 md:p-6">
      <ItemFields
        expiryHint="Leave it blank and FIFO estimates it from the name."
        pastNames={pastNames}
      />
      <div className="flex gap-3">
        <button type="submit" className={primaryButton}>
          Add item
        </button>
        <Link href="/" className={`${outlineButton} h-12`}>
          Cancel
        </Link>
      </div>
    </form>
  );
}

async function FormError({ searchParams }: Props) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="mb-4 rounded-xl bg-expired-tint px-4 py-3 text-sm font-medium text-expired-ink">
      {error}
    </p>
  );
}
