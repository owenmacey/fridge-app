import { describe, it, expect } from "vitest";
import { addDays, daysBetween, toDateInTimeZone, toDayNumber } from "./dates";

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
