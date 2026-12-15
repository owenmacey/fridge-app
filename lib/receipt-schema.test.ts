import { describe, it, expect } from "vitest";
import { zodTextFormat } from "openai/helpers/zod";
import { parseReceipt, receiptModelSchema } from "./receipt-schema";

const TODAY = "2026-12-14";

function item(overrides: Record<string, unknown> = {}) {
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

function receipt(overrides: Record<string, unknown> = {}) {
  return {
    storeName: "Walmart",
    purchaseDate: "2026-12-13",
    items: [item()],
    ...overrides,
  };
}

describe("receiptModelSchema", () => {
  it("converts to a strict JSON Schema OpenAI accepts", () => {
    // zodTextFormat throws if the schema breaks OpenAI's rules (an optional
    // field, a transform...), so this catches mistakes before any API call.
    const format = zodTextFormat(receiptModelSchema, "receipt");
    expect(format.strict).toBe(true);
    expect(format.schema).toMatchObject({
      type: "object",
      required: ["storeName", "purchaseDate", "items"],
      additionalProperties: false,
    });
  });
});

describe("parseReceipt: valid answers", () => {
  it("accepts a normal receipt", () => {
    const result = parseReceipt(receipt(), TODAY);
    expect(result).toEqual({
      ok: true,
      receipt: {
        storeName: "Walmart",
        purchaseDate: "2026-12-13",
        items: [item({ name: "2% milk" })],
      },
    });
  });

  it("accepts unknowns as null", () => {
    const result = parseReceipt(
      receipt({ storeName: null, purchaseDate: null, items: [item({ quantity: null })] }),
      TODAY,
    );
    expect(result.ok).toBe(true);
  });

  it("capitalizes names and keeps brand capitals", () => {
    const result = parseReceipt(
      receipt({ items: [item({ name: " kraft mac and cheese " }), item({ name: "Costco chicken wings" })] }),
      TODAY,
    );
    expect(result.ok && result.receipt.items.map((i) => i.name)).toEqual([
      "Kraft mac and cheese",
      "Costco chicken wings",
    ]);
  });

  it("keeps non-food items, flagged", () => {
    const result = parseReceipt(
      receipt({ items: [item(), item({ name: "paper towels", category: "Other", isFood: false })] }),
      TODAY,
    );
    expect(result.ok && result.receipt.items[1].isFood).toBe(false);
  });
});

describe("parseReceipt: odd values are cleaned, not fatal", () => {
  it("blanks a date that doesn't exist", () => {
    const result = parseReceipt(receipt({ purchaseDate: "2026-02-31" }), TODAY);
    expect(result.ok && result.receipt.purchaseDate).toBeNull();
  });

  it("blanks a date that isn't a date", () => {
    const result = parseReceipt(receipt({ purchaseDate: "Dec 13" }), TODAY);
    expect(result.ok && result.receipt.purchaseDate).toBeNull();
  });

  it("blanks a date in the future", () => {
    const result = parseReceipt(receipt({ purchaseDate: "2026-12-15" }), TODAY);
    expect(result.ok && result.receipt.purchaseDate).toBeNull();
  });

  it("keeps today's date", () => {
    const result = parseReceipt(receipt({ purchaseDate: TODAY }), TODAY);
    expect(result.ok && result.receipt.purchaseDate).toBe(TODAY);
  });

  it("blanks zero or negative quantities", () => {
    const result = parseReceipt(
      receipt({ items: [item({ quantity: 0 }), item({ quantity: -2 })] }),
      TODAY,
    );
    expect(result.ok && result.receipt.items.map((i) => i.quantity)).toEqual([null, null]);
  });

  it("turns blank text into null", () => {
    const result = parseReceipt(receipt({ storeName: "  ", items: [item({ unit: "" })] }), TODAY);
    expect(result.ok && result.receipt.storeName).toBeNull();
    expect(result.ok && result.receipt.items[0].unit).toBeNull();
  });

  it("drops items with a blank name", () => {
    const result = parseReceipt(receipt({ items: [item(), item({ name: "  " })] }), TODAY);
    expect(result.ok && result.receipt.items).toHaveLength(1);
  });
});

describe("parseReceipt: wrong shape fails with a clear message", () => {
  it.each([
    ["not an object", "here are your items"],
    ["null", null],
    ["items missing", { storeName: "Walmart", purchaseDate: null }],
    ["items not a list", receipt({ items: "milk, eggs" })],
    ["a category not on our list", receipt({ items: [item({ category: "Snacks" })] })],
    ["quantity as text", receipt({ items: [item({ quantity: "two" })] })],
    ["isFood missing", receipt({ items: [{ ...item(), isFood: undefined }] })],
  ])("rejects %s", (_label, raw) => {
    const result = parseReceipt(raw, TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("Couldn't read this receipt. Try again with a clearer photo.");
      expect(result.detail).toBeTruthy(); // what went wrong, for the server log
    }
  });

  it("fails when no items were found", () => {
    const result = parseReceipt(receipt({ items: [] }), TODAY);
    expect(result).toEqual({
      ok: false,
      error: "No items found. Make sure the whole receipt is in the photo.",
    });
  });
});
