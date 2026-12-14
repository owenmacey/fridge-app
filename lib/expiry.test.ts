import { describe, it, expect } from "vitest";
import { getExpiryStatus, formatExpiryLabel, countByStatus } from "./expiry";

// Every test pins "today" to a fixed date, so results never depend on
// when or where the tests run.
const TODAY = "2026-12-14";

describe("getExpiryStatus", () => {
  it("is unknown when there is no expiry date", () => {
    expect(getExpiryStatus(null, TODAY)).toBe("unknown");
  });

  it("is expired the day after the expiry date", () => {
    expect(getExpiryStatus("2026-12-13", TODAY)).toBe("expired");
  });

  it("is use-soon on the expiry date itself", () => {
    expect(getExpiryStatus("2026-12-14", TODAY)).toBe("use-soon");
  });

  it("is use-soon exactly 3 days out (inclusive boundary)", () => {
    expect(getExpiryStatus("2026-12-17", TODAY)).toBe("use-soon");
  });

  it("is fresh 4 days out", () => {
    expect(getExpiryStatus("2026-12-18", TODAY)).toBe("fresh");
  });

  it("counts days correctly across a month and year boundary", () => {
    expect(getExpiryStatus("2027-01-02", "2026-12-30")).toBe("use-soon"); // 3 days
    expect(getExpiryStatus("2027-01-03", "2026-12-30")).toBe("fresh"); // 4 days
  });

  it("counts days correctly across a daylight-saving change", () => {
    // Clocks went back on 2026-11-01 in North America, so this week
    // contains a 25-hour day in local time. Still exactly 1 day apart.
    expect(getExpiryStatus("2026-10-31", "2026-11-01")).toBe("expired");
    expect(getExpiryStatus("2026-11-04", "2026-11-01")).toBe("use-soon");
  });
});

describe("formatExpiryLabel", () => {
  it.each([
    [null, "No expiry date"],
    ["2026-12-14", "Expires today"],
    ["2026-12-15", "Expires in 1 day"],
    ["2026-12-16", "Expires in 2 days"],
    ["2026-12-13", "Expired 1 day ago"],
    ["2026-12-04", "Expired 10 days ago"],
  ])("%s -> %s", (expiresAt, label) => {
    expect(formatExpiryLabel(expiresAt, TODAY)).toBe(label);
  });
});

describe("countByStatus", () => {
  it("counts each status, including zeros", () => {
    const dates = ["2026-12-01", "2026-12-14", "2026-12-15", "2027-01-30", null];
    expect(countByStatus(dates, TODAY)).toEqual({
      expired: 1,
      "use-soon": 2,
      fresh: 1,
      unknown: 1,
    });
  });
});
