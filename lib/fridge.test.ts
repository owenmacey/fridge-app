import { describe, it, expect } from "vitest";
import { choosePanelLayout, organizeFridge, summarizeWaste, type FridgeItem } from "./fridge";

const TODAY = "2026-12-14"; // a Monday

let nextId = 0;
function item(name: string, expires_at: string | null, category: string | null = "Produce"): FridgeItem {
  return {
    id: String(nextId++),
    name,
    category,
    quantity: 1,
    unit: null,
    expires_at,
    expiry_estimated: false,
  };
}

describe("organizeFridge", () => {
  const fridge = organizeFridge(
    [
      item("Milk", "2026-12-20", "Dairy & eggs"),
      item("Cheddar", "2026-12-13", "Dairy & eggs"),
      item("Raspberries", "2026-12-09"),
      item("Yogurt", "2026-12-16", "Dairy & eggs"),
      item("Spinach", "2026-12-15"),
      item("Chili", null, "Leftovers"),
      item("Carrots", "2026-12-28"),
      item("Mystery", "2027-01-30", "Not a category"),
      item("Eggs", "2027-01-01", "Dairy & eggs"),
    ],
    TODAY,
  );
  const names = (items: FridgeItem[]) => items.map((i) => i.name);

  it("puts expired items first, oldest first", () => {
    expect(names(fridge.expired)).toEqual(["Raspberries", "Cheddar"]);
  });

  it("puts items due within 3 days in Use first, soonest first", () => {
    expect(names(fridge.useFirst)).toEqual(["Spinach", "Yogurt"]);
  });

  it("shelves everything else by category in catalog order, undated last", () => {
    expect(fridge.shelves.map((s) => [s.category, names(s.items)])).toEqual([
      ["Produce", ["Carrots"]],
      ["Dairy & eggs", ["Milk", "Eggs"]],
      ["Leftovers", ["Chili"]],
      ["Other", ["Mystery"]],
    ]);
  });
});

describe("choosePanelLayout", () => {
  it.each([
    [0, 0, "empty"],
    [0, 5, "single"],
    [4, 0, "single"],
    [1, 6, "split"],
    [8, 6, "stacked"],
  ] as const)("%i expired, %i due -> %s", (expired, due, kind) => {
    expect(choosePanelLayout(expired, due).kind).toBe(kind);
  });

  it("shows fewer big labels when both sections are long", () => {
    expect(choosePanelLayout(8, 6)).toMatchObject({ visibleExpired: 2, visibleUseFirst: 2 });
  });
});

describe("summarizeWaste", () => {
  it("counts eaten and tossed per week, in the app's timezone", () => {
    const record = summarizeWaste(
      [
        { status: "used", finished_at: "2026-12-14T15:00:00Z" }, // this week
        // 9pm Sunday Dec 13 in Toronto, though already Monday in UTC:
        { status: "discarded", finished_at: "2026-12-14T02:00:00Z" },
        { status: "used", finished_at: "2026-11-23T15:00:00Z" }, // oldest week shown
        { status: "used", finished_at: "2026-11-20T15:00:00Z" }, // too old
      ],
      TODAY,
    );

    expect(record.weeks).toEqual([
      { weekStart: "2026-11-23", eaten: 1, tossed: 0 },
      { weekStart: "2026-11-30", eaten: 0, tossed: 0 },
      { weekStart: "2026-12-07", eaten: 0, tossed: 1 },
      { weekStart: "2026-12-14", eaten: 1, tossed: 0 },
    ]);
    expect(record).toMatchObject({ eaten: 2, tossed: 1 });
  });
});
