import { describe, it, expect } from "vitest";
import { filterSuggestions, findMatchStart } from "./suggest";

const OPTIONS = [
  "chicken thighs",
  "chicken breast",
  "ground chicken",
  "cheddar cheese",
  "zucchini",
  "2% milk",
  "milk",
];

describe("filterSuggestions", () => {
  it("shows nothing until the user types", () => {
    expect(filterSuggestions(OPTIONS, "")).toEqual([]);
    expect(filterSuggestions(OPTIONS, "   ")).toEqual([]);
  });

  it("lists names starting with the query first, then later-word matches", () => {
    expect(filterSuggestions(OPTIONS, "chicken")).toEqual([
      "chicken breast",
      "chicken thighs",
      "ground chicken",
    ]);
  });

  it("ignores case", () => {
    expect(filterSuggestions(OPTIONS, "CHED")).toEqual(["cheddar cheese"]);
  });

  it("only matches at the start of a word", () => {
    expect(filterSuggestions(OPTIONS, "chi")).not.toContain("zucchini");
  });

  it("limits how many suggestions it returns", () => {
    expect(filterSuggestions(OPTIONS, "c", 2)).toHaveLength(2);
  });
});

describe("findMatchStart", () => {
  it("returns where the match starts, for highlighting", () => {
    expect(findMatchStart("2% milk", "mil")).toBe(3);
    expect(findMatchStart("milk", "x")).toBe(-1);
  });
});
