import { describe, it, expect } from "vitest";
import { getExpiryStatus, formatDaysLeft } from "./expiry";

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

describe("formatDaysLeft", () => {
  it.each([
    [null, "No date"],
    ["2026-12-14", "Today"],
    ["2026-12-15", "Tomorrow"],
    ["2026-12-16", "In 2 days"],
    ["2026-12-13", "1 day ago"],
    ["2026-12-04", "10 days ago"],
  ])("%s -> %s", (expiresAt, label) => {
    expect(formatDaysLeft(expiresAt, TODAY)).toBe(label);
  });
});
