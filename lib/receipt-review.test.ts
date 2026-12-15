import { describe, it, expect } from "vitest";
import {
  receiptSaveSchema,
  rowExpiry,
  toItemInserts,
  toReviewRows,
  type ReceiptSave,
} from "./receipt-review";
import type { ReceiptItem } from "./receipt-schema";

const BOUGHT = "2026-12-12";

function scanned(overrides: Partial<ReceiptItem> = {}): ReceiptItem {
  return {
    receiptText: "GV WHL MLK 2%",
    name: "2% milk",
    quantity: 1,
    unit: null,
    category: "Dairy & eggs",
    isFood: true,
    ...overrides,
  };
}

function save(items: ReceiptSave["items"], purchaseDate = BOUGHT): ReceiptSave {
  return { purchaseDate, items };
}

function savedItem(overrides: Partial<ReceiptSave["items"][number]> = {}) {
  return {
    name: "2% milk",
    quantity: 1,
    unit: null,
    category: "Dairy & eggs" as const,
    expiresAt: null,
    ...overrides,
  };
}

describe("toReviewRows", () => {
  it("ticks food and leaves non-food unticked", () => {
    const rows = toReviewRows([
      scanned(),
      scanned({ name: "Paper towels", category: "Other", isFood: false }),
    ]);
    expect(rows.map((r) => r.checked)).toEqual([true, false]);
  });

  it("starts with no date override and a text unit", () => {
    const [row] = toReviewRows([scanned({ unit: null })]);
    expect(row.expiryOverride).toBeNull();
    expect(row.unit).toBe("");
  });

  it("gives every row its own key", () => {
    const rows = toReviewRows([scanned(), scanned(), scanned()]);
    expect(new Set(rows.map((r) => r.key)).size).toBe(3);
  });
});

describe("rowExpiry", () => {
  it("estimates from the name and purchase date", () => {
    // Milk keeps 7 days in the shelf-life table.
    expect(rowExpiry({ name: "2% milk", expiryOverride: null }, BOUGHT)).toEqual({
      expiresAt: "2026-12-19",
      estimated: true,
    });
  });

  it("uses a date the user picked, as a real date", () => {
    expect(rowExpiry({ name: "2% milk", expiryOverride: "2026-12-30" }, BOUGHT)).toEqual({
      expiresAt: "2026-12-30",
      estimated: false,
    });
  });

  it("has no date for an unknown food", () => {
    expect(rowExpiry({ name: "Sunset hothouse produce", expiryOverride: null }, BOUGHT)).toEqual({
      expiresAt: null,
      estimated: false,
    });
  });
});

describe("receiptSaveSchema: valid", () => {
  it("accepts ticked items and cleans them", () => {
    const result = receiptSaveSchema.safeParse(
      save([savedItem({ name: " kraft mac and cheese ", unit: "  ", category: "Pantry" })]),
    );
    expect(result.success && result.data.items[0]).toEqual({
      name: "Kraft mac and cheese",
      quantity: 1,
      unit: null,
      category: "Pantry",
      expiresAt: null,
    });
  });

  it("accepts a weight and a chosen date", () => {
    const result = receiptSaveSchema.safeParse(
      save([savedItem({ quantity: 0.285, unit: "kg", expiresAt: "2026-12-20" })]),
    );
    expect(result.success).toBe(true);
  });
});

describe("receiptSaveSchema: invalid", () => {
  it.each([
    ["no items ticked", save([]), "Tick at least one item to add."],
    ["a blank name", save([savedItem({ name: "  " })]), "Every item needs a name."],
    ["a zero quantity", save([savedItem({ quantity: 0 })]), "Quantities must be more than 0."],
    ["an unknown category", save([savedItem({ category: "Snacks" as never })]), "Choose a category for every item."],
    ["an impossible expiry date", save([savedItem({ expiresAt: "2026-02-31" })]), "Enter a valid expiry date."],
    ["a missing purchase date", save([savedItem()], ""), "Enter a valid purchase date."],
  ])("rejects %s", (_label, input, message) => {
    const result = receiptSaveSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(message);
  });
});

describe("toItemInserts", () => {
  it("marks estimates as estimated and picked dates as real", () => {
    const clean = receiptSaveSchema.parse(
      save([savedItem(), savedItem({ name: "Butter", expiresAt: "2027-02-01" })]),
    );
    expect(toItemInserts(clean)).toEqual([
      {
        name: "2% milk",
        quantity: 1,
        unit: null,
        category: "Dairy & eggs",
        expires_at: "2026-12-19",
        expiry_estimated: true,
        source: "receipt",
        added_at: "2026-12-12T12:00:00-05:00",
      },
      {
        name: "Butter",
        quantity: 1,
        unit: null,
        category: "Dairy & eggs",
        expires_at: "2027-02-01",
        expiry_estimated: false,
        source: "receipt",
        added_at: "2026-12-12T12:00:00-05:00",
      },
    ]);
  });

  it("saves a missing quantity as 1", () => {
    const clean = receiptSaveSchema.parse(save([savedItem({ quantity: null })]));
    expect(toItemInserts(clean)[0].quantity).toBe(1);
  });
});
