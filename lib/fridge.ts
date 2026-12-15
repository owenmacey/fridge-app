// Turns a flat list of items into what the homepage shows: what needs you
// now (expired, then due soon), everything else on category shelves, and the
// waste record. Pure functions with `today` passed in, like expiry.ts.

import { CATEGORIES } from "./catalog";
import { addDays, startOfWeek, toDateInTimeZone, type DateString } from "./dates";
import { getExpiryStatus } from "./expiry";

/** The fields of an item the homepage needs. */
export type FridgeItem = {
  id: string;
  name: string;
  category: string | null;
  quantity: number;
  unit: string | null;
  expires_at: DateString | null;
  expiry_estimated: boolean;
};

export type Shelf<T extends FridgeItem = FridgeItem> = { category: string; items: T[] };

export type OrganizedFridge<T extends FridgeItem = FridgeItem> = {
  /** Past their date, oldest first: the surest to need tossing come first. */
  expired: T[];
  /** Due within USE_SOON_DAYS, soonest first. */
  useFirst: T[];
  /** Everything else, grouped by category in the catalog's order. */
  shelves: Shelf<T>[];
};

const OTHER = "Other";

export function organizeFridge<T extends FridgeItem>(items: T[], today: DateString): OrganizedFridge<T> {
  const expired: T[] = [];
  const useFirst: T[] = [];
  const byCategory = new Map<string, T[]>();

  for (const item of items) {
    const status = getExpiryStatus(item.expires_at, today);
    if (status === "expired") expired.push(item);
    else if (status === "use-soon") useFirst.push(item);
    else {
      // Unknown or missing categories (e.g. from old rows) go on "Other".
      const known = (CATEGORIES as readonly string[]).includes(item.category ?? "");
      const category = known ? item.category! : OTHER;
      byCategory.set(category, [...(byCategory.get(category) ?? []), item]);
    }
  }

  const shelves = CATEGORIES.filter((category) => byCategory.has(category)).map((category) => ({
    category,
    items: byCategory.get(category)!.sort(byExpiry),
  }));

  return { expired: expired.sort(byExpiry), useFirst: useFirst.sort(byExpiry), shelves };
}

/** Soonest date first, undated last, then alphabetical so the order is stable. */
function byExpiry(a: FridgeItem, b: FridgeItem): number {
  if (a.expires_at !== b.expires_at) {
    if (a.expires_at === null) return 1;
    if (b.expires_at === null) return -1;
    // "YYYY-MM-DD" strings sort correctly as plain text.
    return a.expires_at < b.expires_at ? -1 : 1;
  }
  return a.name.localeCompare(b.name);
}

export type PanelLayout = {
  /**
   * split: the two sections side by side (at most one expired item).
   * stacked: Toss or check on top, full width (several expired items).
   * single: only one section has anything.
   * empty: nothing needs you.
   */
  kind: "split" | "stacked" | "single" | "empty";
  /** How many big labels each section shows before "N more". */
  visibleExpired: number;
  visibleUseFirst: number;
};

/**
 * Decides how the "needs you" panel is laid out. The limits keep the panel
 * short enough that the "Everything else" heading still shows on the first
 * screen, so people can tell there's more below.
 */
export function choosePanelLayout(expiredCount: number, useFirstCount: number): PanelLayout {
  if (expiredCount === 0 && useFirstCount === 0) {
    return { kind: "empty", visibleExpired: 0, visibleUseFirst: 0 };
  }
  if (expiredCount === 0 || useFirstCount === 0) {
    return { kind: "single", visibleExpired: 3, visibleUseFirst: 3 };
  }
  if (expiredCount === 1) {
    return { kind: "split", visibleExpired: 1, visibleUseFirst: 3 };
  }
  return { kind: "stacked", visibleExpired: 2, visibleUseFirst: 2 };
}

/** An item that has left the fridge, for the waste record. */
export type FinishedItem = {
  status: "used" | "discarded";
  /** ISO timestamp of when it was marked used or tossed. */
  finished_at: string;
};

export type WasteWeek = { weekStart: DateString; eaten: number; tossed: number };

export type WasteRecord = { weeks: WasteWeek[]; eaten: number; tossed: number };

/**
 * Counts eaten vs tossed items per week (Monday to Sunday) for the last
 * `weekCount` weeks, the current week last.
 */
export function summarizeWaste(
  finished: FinishedItem[],
  today: DateString,
  weekCount = 4,
): WasteRecord {
  const thisWeek = startOfWeek(today);
  const weeks: WasteWeek[] = Array.from({ length: weekCount }, (_, i) => ({
    weekStart: addDays(thisWeek, -7 * (weekCount - 1 - i)),
    eaten: 0,
    tossed: 0,
  }));
  const byStart = new Map(weeks.map((week) => [week.weekStart, week]));

  for (const item of finished) {
    // finished_at is a moment in time; which day that was depends on the
    // app's timezone, exactly like "today".
    const week = byStart.get(startOfWeek(toDateInTimeZone(new Date(item.finished_at))));
    if (!week) continue; // older than the window
    if (item.status === "used") week.eaten++;
    else week.tossed++;
  }

  return {
    weeks,
    eaten: weeks.reduce((sum, week) => sum + week.eaten, 0),
    tossed: weeks.reduce((sum, week) => sum + week.tossed, 0),
  };
}
