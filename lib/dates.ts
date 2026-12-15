// Date helpers for "date-only" values.
//
// Expiry dates have no time of day: "the milk expires on Dec 20", not
// "at 00:00 UTC on Dec 20". Postgres `date` columns and <input type="date">
// both use the plain string form "YYYY-MM-DD", so we keep dates as those
// strings everywhere and never let a JavaScript Date object (which is always
// a precise instant in time) decide which calendar day something is on.

/** A calendar date in the form "YYYY-MM-DD", e.g. "2026-12-14". */
export type DateString = string;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Turns "YYYY-MM-DD" into a whole number of days since 1970-01-01.
 * Once dates are plain integers, "how many days apart?" is just subtraction.
 */
export function toDayNumber(date: DateString): number {
  const match = DATE_PATTERN.exec(date);
  if (!match) {
    throw new Error(`Expected a date like "2026-12-14", got "${date}"`);
  }
  const [, year, month, day] = match;
  // Date.UTC treats the parts as UTC, which has no daylight saving changes,
  // so every day is exactly MS_PER_DAY long and the division is exact.
  // (Months are 0-based in JavaScript, hence the - 1.)
  return Date.UTC(Number(year), Number(month) - 1, Number(day)) / MS_PER_DAY;
}

/** The reverse of toDayNumber. */
export function fromDayNumber(dayNumber: number): DateString {
  // toISOString() is always UTC, e.g. "2026-12-14T00:00:00.000Z";
  // the first 10 characters are the date.
  return new Date(dayNumber * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Days from `from` to `to`. Positive if `to` is later, negative if earlier. */
export function daysBetween(from: DateString, to: DateString): number {
  return toDayNumber(to) - toDayNumber(from);
}

/** Adds (or with a negative number, subtracts) whole days. */
export function addDays(date: DateString, days: number): DateString {
  return fromDayNumber(toDayNumber(date) + days);
}

// --- Display formats -------------------------------------------------------
// A DateString has no timezone, so we format it "as UTC": the Date we build
// is midnight UTC on that day, and formatting in UTC can't shift it to the
// day before or after.

function formatUtc(date: DateString, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(
    new Date(toDayNumber(date) * MS_PER_DAY),
  );
}

/** "TUE": the day printed on a day-dot sticker. */
export function formatWeekdayShort(date: DateString): string {
  return formatUtc(date, { weekday: "short" }).toUpperCase();
}

/** "Dec 15" */
export function formatMonthDay(date: DateString): string {
  return formatUtc(date, { month: "short", day: "numeric" });
}

/** "Mon, Dec 28" */
export function formatWeekdayMonthDay(date: DateString): string {
  return formatUtc(date, { weekday: "short", month: "short", day: "numeric" });
}

/** "Monday, December 14" */
export function formatLongDate(date: DateString): string {
  return formatUtc(date, { weekday: "long", month: "long", day: "numeric" });
}

/** The Monday on or before `date` (weeks run Monday to Sunday). */
export function startOfWeek(date: DateString): DateString {
  // getUTCDay() is 0 for Sunday ... 6 for Saturday; shift so Monday is 0.
  const daysSinceMonday = (new Date(toDayNumber(date) * MS_PER_DAY).getUTCDay() + 6) % 7;
  return addDays(date, -daysSinceMonday);
}

// Which calendar day "today" is depends on where you are. Our server
// probably runs in UTC, so at 9pm in Toronto it's already tomorrow there.
// We pick one timezone for the app and always ask "what date is it *there*?"
// Change this to your own IANA timezone name if you're elsewhere.
export const APP_TIME_ZONE = "America/Toronto";

/**
 * The calendar date of a moment in time, as seen in a given timezone.
 * Use it for "today" (pass `new Date()`) and to turn timestamps like
 * `added_at` into a purchase date.
 */
export function toDateInTimeZone(
  instant: Date,
  timeZone: string = APP_TIME_ZONE,
): DateString {
  // Intl does the timezone math (including daylight saving) for us.
  // formatToParts gives labelled pieces, so we don't depend on how any
  // particular locale orders or punctuates a date.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}
