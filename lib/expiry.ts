import { daysBetween, type DateString } from "./dates";

export type ExpiryStatus = "expired" | "use-soon" | "fresh" | "unknown";

/** Items expiring within this many days (inclusive) count as "use soon". */
export const USE_SOON_DAYS = 3;

/**
 * Classifies an expiry date relative to `today`.
 *
 * `today` is a parameter instead of being read from the clock inside, so the
 * function is "pure": the same inputs always give the same output. Tests can
 * pin today to any date they like, and the caller decides which timezone
 * "today" is in.
 */
export function getExpiryStatus(
  expiresAt: DateString | null,
  today: DateString,
): ExpiryStatus {
  if (!expiresAt) return "unknown";

  const daysLeft = daysBetween(today, expiresAt);

  if (daysLeft < 0) return "expired"; // the expiry day itself is still OK to eat
  if (daysLeft <= USE_SOON_DAYS) return "use-soon";
  return "fresh";
}

/** "Expires today", "Expires in 2 days", "Expired 1 day ago", ... */
export function formatExpiryLabel(
  expiresAt: DateString | null,
  today: DateString,
): string {
  if (!expiresAt) return "No expiry date";

  const daysLeft = daysBetween(today, expiresAt);

  if (daysLeft === 0) return "Expires today";
  if (daysLeft > 0) return `Expires in ${pluralDays(daysLeft)}`;
  return `Expired ${pluralDays(-daysLeft)} ago`;
}

function pluralDays(n: number): string {
  return n === 1 ? "1 day" : `${n} days`;
}

/** Counts items per status, for the summary at the top of the homepage. */
export function countByStatus(
  expiryDates: (DateString | null)[],
  today: DateString,
): Record<ExpiryStatus, number> {
  const counts: Record<ExpiryStatus, number> = {
    expired: 0,
    "use-soon": 0,
    fresh: 0,
    unknown: 0,
  };
  for (const expiresAt of expiryDates) {
    counts[getExpiryStatus(expiresAt, today)]++;
  }
  return counts;
}
