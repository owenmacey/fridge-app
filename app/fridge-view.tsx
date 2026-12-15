"use client";

// Draws the homepage from data: the page loads it, this lays it out.
//
// It runs in the browser so the quick buttons feel instant: clicking "Used"
// hides the item straight away (an "optimistic" update) while the server
// saves it. When the save finishes, the real data replaces the guess; if it
// fails, the item comes back and the error is shown.

import { createContext, use, useOptimistic, useTransition } from "react";
import Link from "next/link";
import { keepItem, markAsUsed, tossAllExpired, tossItem } from "./items/actions";
import { TossAllButton } from "./toss-all-button";
import { AddItemButton } from "./add-item-dialog";
import {
  CheckIcon,
  ChevronIcon,
  DayDot,
  SmallDot,
  TrashIcon,
  miniButton,
  primaryButton,
} from "./components/ui";
import {
  addDays,
  formatLongDate,
  formatMonthDay,
  formatWeekdayMonthDay,
  formatWeekdayShort,
  type DateString,
} from "@/lib/dates";
import { formatDaysLeft, getExpiryStatus } from "@/lib/expiry";
import {
  choosePanelLayout,
  organizeFridge,
  type FridgeItem,
  type OrganizedFridge,
  type Shelf,
  type WasteRecord,
} from "@/lib/fridge";

type QuickActions = {
  used: (id: string) => void;
  toss: (id: string) => void;
  keep: (id: string) => void;
  tossAllExpired: () => void;
};

// Lets any label deep in the page call the quick actions without passing
// them down through every component in between.
const QuickActionsContext = createContext<QuickActions | null>(null);

function useQuickActions(): QuickActions {
  const actions = use(QuickActionsContext);
  if (!actions) throw new Error("useQuickActions must be used inside FridgeView");
  return actions;
}

type Change =
  | { kind: "remove"; ids: string[] }
  | { kind: "keep"; id: string; until: DateString };

function applyChange(items: FridgeItem[], change: Change): FridgeItem[] {
  if (change.kind === "remove") return items.filter((item) => !change.ids.includes(item.id));
  return items.map((item) =>
    item.id === change.id ? { ...item, expires_at: change.until, expiry_estimated: false } : item,
  );
}

export function FridgeView({
  items,
  today,
  waste,
  wasteError,
}: {
  items: FridgeItem[];
  today: DateString;
  /** null when the record couldn't be loaded. */
  waste: WasteRecord | null;
  wasteError: string | null;
}) {
  const [shown, showChange] = useOptimistic(items, applyChange);
  const [, startTransition] = useTransition();
  const fridge = organizeFridge(shown, today);

  // Show the change now, then save it. The optimistic version lasts until
  // the save (and the fresh page it brings back) is done.
  function run(change: Change, save: () => Promise<void>) {
    startTransition(async () => {
      showChange(change);
      await save();
    });
  }

  const actions: QuickActions = {
    used: (id) => run({ kind: "remove", ids: [id] }, () => markAsUsed(id)),
    toss: (id) => run({ kind: "remove", ids: [id] }, () => tossItem(id)),
    keep: (id) => run({ kind: "keep", id, until: addDays(today, 1) }, () => keepItem(id)),
    tossAllExpired: () =>
      run({ kind: "remove", ids: fridge.expired.map((item) => item.id) }, () => tossAllExpired()),
  };

  return (
    <QuickActionsContext value={actions}>
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-9 lg:grid-cols-[minmax(0,1fr)_330px]">
      <main>
        <h1 className="mt-2.5 mb-4 font-label text-[26px] leading-none font-bold tracking-wide md:mt-2 md:text-[30px]">
          {formatLongDate(today)}
        </h1>

        {items.length === 0 ? (
          <EmptyFridge />
        ) : (
          <>
            <NeedsYou fridge={fridge} today={today} />
            <EverythingElse shelves={fridge.shelves} today={today} />
          </>
        )}
      </main>

      <aside className="mt-8 flex flex-col gap-4 lg:sticky lg:top-5 lg:mt-[56px]">
        {waste ? (
          <WasteCard record={waste} />
        ) : (
          <Card title="Waste record">
            <p className="text-sm text-muted">
              Couldn&apos;t load your record: {wasteError}
            </p>
          </Card>
        )}
        {fridge.useFirst.length > 0 && (
          <>
            <ShoppingCard items={fridge.useFirst} today={today} />
            <CookCard items={fridge.useFirst} />
          </>
        )}
      </aside>
    </div>
    </QuickActionsContext>
  );
}

function EmptyFridge() {
  return (
    <section className="rounded-[18px] bg-shelf px-6 py-10 text-center md:py-14">
      <h2 className="font-label text-[28px] leading-tight font-bold tracking-wide">Your fridge is empty</h2>
      <p className="mx-auto mt-2 max-w-sm text-muted">
        Add what you bought and FIFO keeps track of what to use first.
      </p>
      <AddItemButton className={`${primaryButton} mt-6`} />
    </section>
  );
}

// ---------------------------------------------------------------------------
// The "needs you" panel: Toss or check, and Use first.

function NeedsYou({ fridge, today }: { fridge: OrganizedFridge; today: DateString }) {
  const layout = choosePanelLayout(fridge.expired.length, fridge.useFirst.length);

  if (layout.kind === "empty") {
    return (
      <section className="rounded-[18px] bg-steel-deep px-6 py-5">
        <h2 className="font-label text-[22px] font-bold tracking-wide">Nothing due this week</h2>
      </section>
    );
  }

  // In the split layout the Toss column is narrow, so its buttons go under
  // the label instead of inside it.
  const narrowToss = layout.kind === "split";

  return (
    <section
      aria-label="Needs you"
      className={`grid grid-cols-[minmax(0,1fr)] gap-7 rounded-[18px] bg-steel-deep px-4 pt-5 pb-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_1px_2px_rgb(20_25_30/0.12)] md:px-[26px] md:pt-[22px] md:pb-7 ${
        layout.kind === "split" ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:gap-8" : ""
      }`}
    >
      {fridge.expired.length > 0 && (
        <div>
          <SectionHeading title="Toss or check" count={fridge.expired.length}>
            {fridge.expired.length >= 2 && <TossAllButtonConnected count={fridge.expired.length} />}
          </SectionHeading>
          <div className="flex flex-col gap-2.5">
            {fridge.expired.slice(0, layout.visibleExpired).map((item, i) => (
              <ExpiredLabel key={item.id} item={item} today={today} tilt={i} narrow={narrowToss} />
            ))}
          </div>
          <MoreList
            items={fridge.expired.slice(layout.visibleExpired)}
            summary={(n) => `${n} more to check`}
            today={today}
            actions="toss"
          />
        </div>
      )}

      {fridge.useFirst.length > 0 && (
        <div>
          <SectionHeading title="Use first" count={fridge.useFirst.length} />
          <div className="flex flex-col gap-2.5">
            {fridge.useFirst.slice(0, layout.visibleUseFirst).map((item, i) => (
              <UseFirstLabel key={item.id} item={item} today={today} tilt={i} />
            ))}
          </div>
          <MoreList
            items={fridge.useFirst.slice(layout.visibleUseFirst)}
            summary={(n) => `${n} more due this week`}
            today={today}
            actions="used"
          />
        </div>
      )}
    </section>
  );
}

function SectionHeading({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex min-h-9 items-center gap-2.5">
      <h2 className="font-label text-[21px] font-bold tracking-wide uppercase">{title}</h2>
      <span className="inline-flex h-[22px] min-w-6 items-center justify-center rounded-full bg-white px-1.5 text-[12.5px] font-bold">
        {count}
      </span>
      {children}
    </div>
  );
}

function dotLabel(item: FridgeItem, prefix: string) {
  if (!item.expires_at) return "No expiry date";
  return `${prefix} ${formatWeekdayMonthDay(item.expires_at)}${item.expiry_estimated ? ", estimated" : ""}`;
}

/** The tape label shared by both sections: sticker, name, and a right side. */
function TapeLabel({
  item,
  tilt,
  dot,
  expired = false,
  sub,
  children,
}: {
  item: FridgeItem;
  tilt: number;
  dot: React.ReactNode;
  expired?: boolean;
  /** The small line under the name. */
  sub: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="relative pl-[22px]">
      <div className="absolute top-1/2 left-[-4px] z-10 -translate-y-1/2">{dot}</div>
      <div
        className={`flex min-h-[62px] items-center gap-3 py-2 pr-2.5 pl-9 md:min-h-[66px] md:pr-3.5 ${
          expired ? "tape tape-expired" : "tape"
        } tilt-${tilt % 3}`}
      >
        <div className="min-w-0 flex-1">
          <Link
            href={`/items/${item.id}/edit`}
            className="block truncate font-label text-[22px] leading-[1.05] font-bold tracking-wider uppercase hover:underline md:text-[24px]"
          >
            {item.name}
          </Link>
          <div className="mt-0.5 truncate text-xs font-medium text-tape-ink">{sub}</div>
        </div>
        {children}
      </div>
    </div>
  );
}

function amount(item: FridgeItem) {
  return `${item.quantity}${item.unit ? ` ${item.unit}` : ""}`;
}

function ExpiredLabel({
  item,
  today,
  tilt,
  narrow,
}: {
  item: FridgeItem;
  today: DateString;
  tilt: number;
  narrow: boolean;
}) {
  const date = item.expires_at!;
  const when = formatDaysLeft(date, today);
  const dot = (
    <DayDot
      status="expired"
      weekday={formatWeekdayShort(date)}
      estimated={item.expiry_estimated}
      label={dotLabel(item, "Expired")}
      className="size-[52px] text-[16px] md:size-[54px] md:text-[17px]"
    />
  );

  return (
    <div>
      <TapeLabel
        item={item}
        tilt={tilt}
        dot={dot}
        expired
        sub={
          <>
            {/* Phones show when it expired here, to leave room for buttons. */}
            <span className="md:hidden">
              {when} · {formatMonthDay(date)}
            </span>
            <span className="hidden md:inline">
              {amount(item)}
              {item.category ? ` · ${item.category}` : ""}
            </span>
          </>
        }
      >
        <div className="hidden shrink-0 text-right whitespace-nowrap md:block">
          <div className="text-sm font-bold text-expired-ink">{when}</div>
          <div className="mt-px text-[12.5px] font-medium text-tape-ink">
            {formatMonthDay(date)}
            {item.expiry_estimated ? " · estimated" : ""}
          </div>
        </div>
        <TossActions item={item} variant="icon" className="flex md:hidden" />
        {!narrow && <TossActions item={item} variant="text" className="hidden md:flex" />}
      </TapeLabel>
      {narrow && <TossActions item={item} variant="outline" className="mt-3 ml-[22px] hidden md:flex" />}
    </div>
  );
}

function TossActions({
  item,
  variant,
  className = "",
}: {
  item: FridgeItem;
  variant: "icon" | "text" | "outline";
  className?: string;
}) {
  const actions = useQuickActions();
  const look =
    variant === "outline"
      ? "inline-flex h-[38px] items-center rounded-[10px] border-[1.5px] border-ink px-3.5 text-sm font-semibold hover:bg-white/50"
      : variant === "icon"
        ? `${miniButton} w-10 px-0`
        : miniButton;

  return (
    <div className={`shrink-0 gap-1.5 ${className || "flex"}`}>
      <button
        type="button"
        onClick={() => actions.toss(item.id)}
        className={look}
        title="Tossed it"
        aria-label={`Tossed ${item.name}`}
      >
        {variant === "icon" ? <TrashIcon /> : "Tossed"}
      </button>
      <button
        type="button"
        onClick={() => actions.keep(item.id)}
        className={look}
        title="Still good: due tomorrow"
        aria-label={`${item.name} is still good`}
      >
        {variant === "icon" ? <CheckIcon /> : "Still good"}
      </button>
    </div>
  );
}

function UseFirstLabel({ item, today, tilt }: { item: FridgeItem; today: DateString; tilt: number }) {
  const date = item.expires_at!;
  const actions = useQuickActions();
  const dot = (
    <DayDot
      status="use-soon"
      weekday={formatWeekdayShort(date)}
      estimated={item.expiry_estimated}
      label={dotLabel(item, "Expires")}
      className="size-[52px] text-[16px] md:size-[54px] md:text-[17px]"
    />
  );

  return (
    <TapeLabel
      item={item}
      tilt={tilt}
      dot={dot}
      sub={`${amount(item)}${item.category ? ` · ${item.category}` : ""}`}
    >
      <div className="shrink-0 text-right whitespace-nowrap">
        <div className="text-sm font-bold text-soon-ink">{formatDaysLeft(date, today)}</div>
        <div className="mt-px text-[12.5px] font-medium text-tape-ink">
          {formatMonthDay(date)}
          {item.expiry_estimated ? " · est." : ""}
        </div>
      </div>
      <button
        type="button"
        onClick={() => actions.used(item.id)}
        className={`${miniButton} w-10 px-0 md:w-auto md:px-2.5`}
        aria-label={`Used ${item.name}`}
        title="Used it"
      >
        <CheckIcon className="size-[18px] md:hidden" />
        <span className="hidden md:inline">Used</span>
      </button>
    </TapeLabel>
  );
}

/** "N more…" under a section: opens into compact rows. */
function MoreList({
  items,
  summary,
  today,
  actions,
}: {
  items: FridgeItem[];
  summary: (count: number) => string;
  today: DateString;
  actions: "toss" | "used";
}) {
  if (items.length === 0) return null;
  return (
    <details className="group mt-3 md:ml-[22px]">
      <summary className="flex min-h-[46px] items-center gap-2 rounded-[10px] bg-white/50 px-3.5 text-sm font-semibold group-open:rounded-b-none">
        <ChevronIcon />
        {summary(items.length)}
      </summary>
      <ul className="rounded-b-[10px] bg-white/70 px-3.5 pb-1">
        {items.map((item) => (
          <CompactRow key={item.id} item={item} today={today}>
            {actions === "toss" ? (
              <TossActions item={item} variant="icon" />
            ) : (
              <UsedButton item={item} />
            )}
          </CompactRow>
        ))}
      </ul>
    </details>
  );
}

// ---------------------------------------------------------------------------
// Everything else: one collapsible row per category.

function EverythingElse({ shelves, today }: { shelves: Shelf[]; today: DateString }) {
  if (shelves.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-3 font-label text-[21px] font-bold tracking-wide uppercase">Everything else</h2>
      <div className="divide-y divide-rule overflow-hidden rounded-[14px] bg-shelf shadow-[0_1px_2px_rgb(20_25_30/0.08)]">
        {shelves.map((shelf) => {
          const next = shelf.items[0];
          return (
            <details key={shelf.category}>
              <summary className="flex min-h-14 items-center gap-3 px-4 md:px-[18px]">
                <ChevronIcon />
                <span className="font-label text-[19px] font-bold tracking-wide uppercase">{shelf.category}</span>
                <span className="inline-flex h-[22px] min-w-6 items-center justify-center rounded-full bg-rule px-1.5 text-[12.5px] font-bold">
                  {shelf.items.length}
                </span>
                <span className="ml-auto hidden truncate text-[13.5px] text-muted sm:block">
                  <b className="font-semibold text-ink">{next.name}</b> ·{" "}
                  {next.expires_at ? formatMonthDay(next.expires_at) : "no date"}
                </span>
              </summary>
              <ul className="px-4 pb-2.5 md:pr-[18px] md:pl-12">
                {shelf.items.map((item) => (
                  <CompactRow key={item.id} item={item} today={today}>
                    <UsedButton item={item} />
                  </CompactRow>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </section>
  );
}

const DATE_TEXT: Record<ReturnType<typeof getExpiryStatus>, string> = {
  expired: "text-expired-ink",
  "use-soon": "text-soon-ink",
  fresh: "text-fresh-ink",
  unknown: "text-muted",
};

/** A quiet one-line item: small dot, name, date, one action. */
function CompactRow({
  item,
  today,
  children,
}: {
  item: FridgeItem;
  today: DateString;
  children: React.ReactNode;
}) {
  const status = getExpiryStatus(item.expires_at, today);
  return (
    <li className="flex min-h-[52px] items-center gap-3 border-t border-[#dde1e5] py-1.5 first:border-t-0 sm:first:border-t">
      <SmallDot status={status} estimated={item.expiry_estimated} />
      <div className="min-w-0 flex-1">
        <Link href={`/items/${item.id}/edit`} className="font-semibold hover:underline">
          {item.name}
        </Link>
        <span className="ml-1.5 text-[13px] text-muted">{amount(item)}</span>
        <div className={`text-[13px] font-semibold sm:hidden ${DATE_TEXT[status]}`}>
          <DateText item={item} today={today} />
        </div>
      </div>
      <span className={`hidden text-right text-[13.5px] font-semibold whitespace-nowrap sm:block ${DATE_TEXT[status]}`}>
        <DateText item={item} today={today} />
      </span>
      {children}
    </li>
  );
}

function DateText({ item, today }: { item: FridgeItem; today: DateString }) {
  if (!item.expires_at) return <>No date</>;
  return (
    <>
      {formatDaysLeft(item.expires_at, today)} · {formatWeekdayMonthDay(item.expires_at)}
      {item.expiry_estimated && <span className="font-medium text-muted"> est.</span>}
    </>
  );
}

function UsedButton({ item }: { item: FridgeItem }) {
  const actions = useQuickActions();
  return (
    <button
      type="button"
      onClick={() => actions.used(item.id)}
      className={`${miniButton} shrink-0`}
      aria-label={`Used ${item.name}`}
    >
      Used
    </button>
  );
}

function TossAllButtonConnected({ count }: { count: number }) {
  const actions = useQuickActions();
  return <TossAllButton count={count} onConfirm={actions.tossAllExpired} />;
}

// ---------------------------------------------------------------------------
// The side rail (under everything on phones).

function Card({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[14px] bg-shelf px-[18px] pt-[18px] pb-5 shadow-[0_1px_2px_rgb(20_25_30/0.08)]">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-label text-[19px] font-bold tracking-wide uppercase">{title}</h2>
        {aside && <span className="text-[13px] text-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function WasteCard({ record }: { record: WasteRecord }) {
  const most = Math.max(1, ...record.weeks.map((week) => week.eaten + week.tossed));

  return (
    <Card title="Waste record" aside="4 weeks">
      {record.eaten + record.tossed === 0 ? (
        <p className="text-sm text-muted">Mark things used or tossed and your record starts here.</p>
      ) : (
        <>
          <div className="mb-4 flex gap-7">
            <p className="flex items-baseline gap-1.5 text-fresh-ink">
              <b className="font-label text-[38px] leading-none font-extrabold">{record.eaten}</b>
              <span className="text-[13px] font-semibold">eaten</span>
            </p>
            <p className="flex items-baseline gap-1.5 text-expired-ink">
              <b className="font-label text-[38px] leading-none font-extrabold">{record.tossed}</b>
              <span className="text-[13px] font-semibold">tossed</span>
            </p>
          </div>
          <ul className="flex flex-col gap-[7px]">
            {record.weeks.map((week) => (
              <li
                key={week.weekStart}
                className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-2 text-[12.5px] text-[#454a50]"
                aria-label={`Week of ${formatMonthDay(week.weekStart)}: ${week.eaten} eaten, ${week.tossed} tossed`}
              >
                <span aria-hidden="true">{formatMonthDay(week.weekStart)}</span>
                <span aria-hidden="true" className="flex h-2.5 overflow-hidden rounded-[5px] bg-[#dde1e5]">
                  <span className="bg-fresh" style={{ width: `${(week.eaten / most) * 100}%` }} />
                  <span className="bg-expired" style={{ width: `${(week.tossed / most) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function ShoppingCard({ items, today }: { items: FridgeItem[]; today: DateString }) {
  // One line per name, even if there are two of the same thing.
  const seen = new Set<string>();
  const unique = items.filter((item) => {
    const key = item.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return (
    <Card title="Shopping list">
      <ul className="flex flex-col">
        {unique.map((item) => (
          <li
            key={item.id}
            className="flex justify-between gap-2.5 border-t border-[#dde1e5] py-2.5 text-sm first:border-t-0 first:pt-0"
          >
            {item.name}
            <span className="text-right text-[13px] text-muted">{formatDaysLeft(item.expires_at, today)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function CookCard({ items }: { items: FridgeItem[] }) {
  return (
    <Card title="Cook with what's due">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {items.slice(0, 6).map((item) => (
          <span key={item.id} className="rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold">
            {item.name}
          </span>
        ))}
      </div>
      <p className="text-[13px] text-muted">Recipes coming soon</p>
    </Card>
  );
}
