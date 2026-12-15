import { describe, it, expect } from "vitest";
import {
  filterSuggestions,
  filterSuggestionsWithHistory,
  findMatchStart,
  rankPastNames,
} from "./suggest";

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

describe("filterSuggestionsWithHistory", () => {
  const BUILT_IN = ["Chicken thighs", "Chicken breast", "Ground chicken", "Milk"];

  it("puts the user's own names first, in their ranked order", () => {
    const history = ["Costco chicken wings", "Chicken nuggets", "Chicken thighs"];
    expect(filterSuggestionsWithHistory(history, BUILT_IN, "chi")).toEqual([
      "Chicken nuggets",
      "Chicken thighs",
      "Costco chicken wings",
      "Chicken breast",
      "Ground chicken",
    ]);
  });

  it("shows a name once even if the capitals differ", () => {
    expect(filterSuggestionsWithHistory(["milk"], BUILT_IN, "mi")).toEqual(["milk"]);
  });

  it("stops at the limit", () => {
    expect(filterSuggestionsWithHistory(["Chicken soup"], BUILT_IN, "chi", 2)).toEqual([
      "Chicken soup",
      "Chicken breast",
    ]);
  });

  it("shows nothing until the user types", () => {
    expect(filterSuggestionsWithHistory(["Milk"], BUILT_IN, "")).toEqual([]);
  });
});

describe("rankPastNames", () => {
  it("ranks by how often a name was added, then by most recent", () => {
    const rows = [
      { name: "Yogurt" },
      { name: "Milk" },
      { name: "Kraft mac and cheese" },
      { name: "milk" },
      { name: "Kraft mac and cheese" },
      { name: "Eggs" },
    ];
    expect(rankPastNames(rows)).toEqual(["Milk", "Kraft mac and cheese", "Yogurt", "Eggs"]);
  });

  it("tidies spaces and skips blanks", () => {
    expect(rankPastNames([{ name: "  Costco   chicken wings " }, { name: "  " }])).toEqual([
      "Costco chicken wings",
    ]);
  });

  it("keeps at most `limit` names", () => {
    expect(rankPastNames([{ name: "A" }, { name: "B" }, { name: "C" }], 2)).toEqual(["A", "B"]);
  });
});
