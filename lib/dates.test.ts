import { describe, it, expect } from "vitest";
import {
  addDays,
  daysBetween,
  formatLongDate,
  formatMonthDay,
  formatWeekdayMonthDay,
  formatWeekdayShort,
  startOfWeek,
  toDateInTimeZone,
  toDayNumber,
} from "./dates";

describe("date-only helpers", () => {
  it("counts days between dates, negative when going backwards", () => {
    expect(daysBetween("2026-12-14", "2026-12-16")).toBe(2);
    expect(daysBetween("2026-12-16", "2026-12-14")).toBe(-2);
  });

  it("handles leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });

  it("rejects strings that aren't YYYY-MM-DD", () => {
    expect(() => toDayNumber("Dec 14 2026")).toThrow();
  });
});

describe("toDateInTimeZone", () => {
  // 02:00 UTC on Dec 15 is still 9pm on Dec 14 in Toronto (UTC-5).
  // This is the exact bug the app timezone exists to prevent.
  const lateEveningInToronto = new Date("2026-12-15T02:00:00Z");

  it("gives the local calendar date, not the UTC one", () => {
    expect(toDateInTimeZone(lateEveningInToronto, "America/Toronto")).toBe("2026-12-14");
    expect(toDateInTimeZone(lateEveningInToronto, "UTC")).toBe("2026-12-15");
  });
});

describe("display formats", () => {
  // 2026-12-14 is a Monday.
  it("formats the pieces shown on labels", () => {
    expect(formatWeekdayShort("2026-12-15")).toBe("TUE");
    expect(formatMonthDay("2026-12-15")).toBe("Dec 15");
    expect(formatWeekdayMonthDay("2026-12-28")).toBe("Mon, Dec 28");
    expect(formatLongDate("2026-12-14")).toBe("Monday, December 14");
  });

  it("finds the Monday a week starts on", () => {
    expect(startOfWeek("2026-12-14")).toBe("2026-12-14"); // Monday itself
    expect(startOfWeek("2026-12-20")).toBe("2026-12-14"); // Sunday
    expect(startOfWeek("2027-01-01")).toBe("2026-12-28"); // across a year
  });
});
