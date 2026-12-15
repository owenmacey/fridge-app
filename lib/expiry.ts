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

/**
 * The short "how long is left" text on each label:
 * "Today", "Tomorrow", "In 5 days", "1 day ago", "No date".
 */
export function formatDaysLeft(
  expiresAt: DateString | null,
  today: DateString,
): string {
  if (!expiresAt) return "No date";

  const daysLeft = daysBetween(today, expiresAt);

  if (daysLeft === 0) return "Today";
  if (daysLeft === 1) return "Tomorrow";
  if (daysLeft > 1) return `In ${daysLeft} days`;
  return daysLeft === -1 ? "1 day ago" : `${-daysLeft} days ago`;
}
