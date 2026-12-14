import { describe, it, expect } from "vitest";
import {
  estimateExpiry,
  findFoodType,
  getCategory,
  getShelfLifeDays,
  resolveExpiry,
} from "./shelf-life";
import { CATEGORIES, NAME_SUGGESTIONS } from "./catalog";

const PURCHASED = "2026-12-14";

describe("estimateExpiry", () => {
  it("adds the shelf life to the purchase date", () => {
    expect(estimateExpiry("milk", PURCHASED)).toBe("2026-12-21"); // 7 days
    expect(estimateExpiry("chicken", PURCHASED)).toBe("2026-12-16"); // 2 days
  });

  it("rolls over into the next month and year", () => {
    expect(estimateExpiry("eggs", PURCHASED)).toBe("2027-01-18"); // 35 days
  });

  it("returns null for items it doesn't recognise", () => {
    expect(estimateExpiry("dragonfruit", PURCHASED)).toBeNull();
    expect(estimateExpiry("", PURCHASED)).toBeNull();
  });
});

describe("getShelfLifeDays name matching", () => {
  it("ignores case, punctuation and numbers", () => {
    expect(getShelfLifeDays("2% MILK!")).toBe(7);
  });

  it("matches a key inside a longer name", () => {
    expect(getShelfLifeDays("Boneless chicken breast")).toBe(2);
  });

  it("matches plurals, including -es and -ies", () => {
    expect(getShelfLifeDays("eggs")).toBe(35);
    expect(getShelfLifeDays("tomatoes")).toBe(7);
    expect(getShelfLifeDays("strawberries")).toBe(5);
  });

  it("prefers the most specific (longest) match", () => {
    expect(getShelfLifeDays("sour cream")).toBe(14); // not cream (7)
    expect(getShelfLifeDays("lean ground beef")).toBe(2); // not beef (4)
  });

  it("only matches whole words", () => {
    expect(getShelfLifeDays("milkshake")).toBeNull(); // contains "milk"
    expect(getShelfLifeDays("shampoo")).toBeNull(); // contains "ham"
  });

  it("goes by the last noun when several foods are named", () => {
    expect(getCategory("orange juice")).toBe("Drinks"); // not oranges
    expect(getShelfLifeDays("strawberry yogurt")).toBe(14); // yogurt, not strawberries
    expect(getShelfLifeDays("peanut butter")).toBe(90); // not dairy butter
  });
});

describe("getCategory", () => {
  it("finds the category for a recognised name", () => {
    expect(getCategory("Chicken thighs")).toBe("Meat & seafood");
    expect(getCategory("cherry tomatoes")).toBe("Produce");
  });

  it("returns null for unknown names", () => {
    expect(getCategory("dragonfruit")).toBeNull();
  });
});

describe("catalog consistency", () => {
  // Guards against adding a dropdown suggestion the lookup can't handle.
  it.each(NAME_SUGGESTIONS)("recognises the suggestion %s", (name) => {
    const food = findFoodType(name);
    expect(food).not.toBeNull();
    expect(CATEGORIES).toContain(food!.category);
  });
});

describe("resolveExpiry", () => {
  const base = { name: "milk", purchaseDate: PURCHASED };

  it("estimates when the date is left blank", () => {
    expect(resolveExpiry({ ...base, submitted: undefined })).toEqual({
      expiresAt: "2026-12-21",
      estimated: true,
    });
  });

  it("leaves the date empty (not estimated) for unknown items", () => {
    expect(resolveExpiry({ ...base, name: "dragonfruit", submitted: undefined })).toEqual({
      expiresAt: null,
      estimated: false,
    });
  });

  it("uses a typed date as a real date", () => {
    expect(resolveExpiry({ ...base, submitted: "2026-12-30" })).toEqual({
      expiresAt: "2026-12-30",
      estimated: false,
    });
  });

  it("keeps an unchanged estimate marked as estimated when editing", () => {
    const previous = { expiresAt: "2026-12-21", estimated: true };
    expect(resolveExpiry({ ...base, submitted: "2026-12-21", previous })).toEqual(previous);
  });

  it("treats a changed estimate as a real date when editing", () => {
    const previous = { expiresAt: "2026-12-21", estimated: true };
    expect(resolveExpiry({ ...base, submitted: "2026-12-22", previous })).toEqual({
      expiresAt: "2026-12-22",
      estimated: false,
    });
  });
});
