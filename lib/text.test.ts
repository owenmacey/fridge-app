import { describe, it, expect } from "vitest";
import { capitalizeFirst } from "./text";

describe("capitalizeFirst", () => {
  it.each([
    ["milk", "Milk"],
    ["kraft mac and cheese", "Kraft mac and cheese"],
    ["Costco chicken wings", "Costco chicken wings"],
    ["2% milk", "2% milk"],
    ["", ""],
  ])("%s -> %s", (input, output) => {
    expect(capitalizeFirst(input)).toBe(output);
  });
});
