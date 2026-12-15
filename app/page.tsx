import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { logout } from "./login/actions";
import { FridgeView } from "./fridge-view";
import { CameraIcon, PlusIcon, SiteHeader, outlineButton } from "./components/ui";
import { AddItemButton, AddItemDialog } from "./add-item-dialog";
import { getPastNames } from "./items/past-names";
import { addDays, startOfWeek, toDateInTimeZone } from "@/lib/dates";
import { summarizeWaste, type FinishedItem, type FridgeItem } from "@/lib/fridge";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

// The header and layout are a static shell that loads instantly; everything
// that depends on who is logged in, the request, or today's date streams in
// inside the <Suspense> boundaries.
export default function Home({ searchParams }: Props) {
  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 pb-28 md:px-7 md:pb-20">
      <SiteHeader>
        <div className="flex items-center gap-3.5">
          <Link href="/scan" className={`${outlineButton} h-12 max-md:hidden`}>
            <CameraIcon />
            Scan receipt
          </Link>
          {/* The button works straight away with the built-in suggestions;
              the user's own past names arrive a moment later. */}
          <Suspense fallback={<AddItemDialog />}>
            <AddItemWithHistory />
          </Suspense>
          <Suspense fallback={<div className="size-10" />}>
            <UserMenu />
          </Suspense>
        </div>
      </SiteHeader>

      <Suspense fallback={null}>
        <FormError searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<p className="py-16 text-center text-muted">Opening the fridge…</p>}>
        <Fridge />
      </Suspense>

      <PhoneActions />
    </div>
  );
}

/** Phones: the two ways to add food, at the bottom where a thumb reaches. */
function PhoneActions() {
  return (
    <div className="fixed right-4 bottom-5 z-20 flex items-center gap-3 md:hidden">
      <Link
        href="/scan"
        aria-label="Scan receipt"
        className="inline-flex size-14 items-center justify-center rounded-full border-[1.5px] border-ink bg-shelf text-ink shadow-[0_8px_24px_rgb(0_0_0/0.18)]"
      >
        <CameraIcon className="size-6" />
      </Link>
      <AddItemButton className="inline-flex h-14 items-center gap-2 rounded-full bg-ink px-5 text-base font-bold text-white shadow-[0_8px_24px_rgb(0_0_0/0.3)]">
        <PlusIcon className="size-5" />
        Add item
      </AddItemButton>
    </div>
  );
}

async function AddItemWithHistory() {
  return <AddItemDialog pastNames={await getPastNames()} />;
}

async function UserMenu() {
  const supabase = createClient(await cookies());
  const { data: claims } = await supabase.auth.getClaims();
  const email = claims?.claims.email ?? "";

  // <details> gives a working dropdown with no JavaScript.
  return (
    <details className="relative">
      <summary
        aria-label="Account"
        className="flex size-10 items-center justify-center rounded-full bg-ink text-[15px] font-bold text-steel uppercase"
      >
        {email.charAt(0) || "?"}
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-64 rounded-xl bg-white p-2 shadow-[0_8px_30px_rgb(20_25_30/0.18)]">
        <p className="truncate px-3 py-2 text-sm text-muted">{email}</p>
        <form action={logout}>
          <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-shelf">
            Log out
          </button>
        </form>
      </div>
    </details>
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

const ITEM_COLUMNS = "id, name, category, quantity, unit, expires_at, expiry_estimated";

async function Fridge() {
  const supabase = createClient(await cookies());

  // Read the clock once, here, and pass "today" down. connection() tells
  // Next.js that everything after it runs per request, never at build time,
  // so it doesn't warn about reading the clock (an "unstable value").
  await connection();
  const today = toDateInTimeZone(new Date());
  // A day of slack before the first week; summarizeWaste does the exact cut.
  const wasteSince = `${addDays(startOfWeek(today), -22)}T00:00:00Z`;

  const [itemsResult, finishedResult] = await Promise.all([
    supabase.from("items").select(ITEM_COLUMNS).eq("status", "active"),
    supabase
      .from("items")
      .select("status, finished_at")
      .in("status", ["used", "discarded"])
      .gte("finished_at", wasteSince),
  ]);

  if (itemsResult.error) {
    return (
      <p role="alert" className="mt-6 rounded-xl bg-expired-tint px-4 py-3 text-sm font-medium text-expired-ink">
        Couldn&apos;t load your fridge: {itemsResult.error.message}
      </p>
    );
  }

  const items = itemsResult.data as FridgeItem[];
  const waste = finishedResult.error
    ? null
    : summarizeWaste(finishedResult.data as FinishedItem[], today);

  return (
    <FridgeView
      items={items}
      today={today}
      waste={waste}
      wasteError={finishedResult.error?.message ?? null}
    />
  );
}
