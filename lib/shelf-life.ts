import { addDays, type DateString } from "./dates";
import type { Category } from "./catalog";

type FoodType = { days: number; category: Category };

// Typical refrigerator shelf life in days, from purchase, for unopened or
// fresh items, plus the category each food belongs in. Shelf lives are
// rough, conservative averages (in the spirit of the USDA FoodKeeper guide),
// meant to give a sensible default, not food-safety advice.
// Keys are lowercase and singular; matching handles plurals.
export const FOOD_TYPES: Record<string, FoodType> = {
  // Dairy & eggs
  milk: { days: 7, category: "Dairy & eggs" },
  cream: { days: 7, category: "Dairy & eggs" },
  "sour cream": { days: 14, category: "Dairy & eggs" },
  "cream cheese": { days: 14, category: "Dairy & eggs" },
  "cottage cheese": { days: 7, category: "Dairy & eggs" },
  yogurt: { days: 14, category: "Dairy & eggs" },
  cheese: { days: 21, category: "Dairy & eggs" },
  butter: { days: 60, category: "Dairy & eggs" },
  egg: { days: 35, category: "Dairy & eggs" },

  // Meat & seafood (raw)
  chicken: { days: 2, category: "Meat & seafood" },
  turkey: { days: 2, category: "Meat & seafood" },
  "ground beef": { days: 2, category: "Meat & seafood" },
  steak: { days: 4, category: "Meat & seafood" },
  beef: { days: 4, category: "Meat & seafood" },
  pork: { days: 4, category: "Meat & seafood" },
  bacon: { days: 7, category: "Meat & seafood" },
  sausage: { days: 2, category: "Meat & seafood" },
  fish: { days: 2, category: "Meat & seafood" },
  salmon: { days: 2, category: "Meat & seafood" },
  shrimp: { days: 2, category: "Meat & seafood" },

  // Deli
  ham: { days: 5, category: "Deli" },
  salami: { days: 21, category: "Deli" },
  "hot dog": { days: 14, category: "Deli" },
  hummus: { days: 7, category: "Deli" },

  // Produce
  lettuce: { days: 7, category: "Produce" },
  salad: { days: 4, category: "Produce" },
  spinach: { days: 5, category: "Produce" },
  kale: { days: 5, category: "Produce" },
  broccoli: { days: 5, category: "Produce" },
  cauliflower: { days: 7, category: "Produce" },
  cabbage: { days: 14, category: "Produce" },
  carrot: { days: 21, category: "Produce" },
  celery: { days: 14, category: "Produce" },
  cucumber: { days: 7, category: "Produce" },
  tomato: { days: 7, category: "Produce" },
  pepper: { days: 7, category: "Produce" },
  mushroom: { days: 5, category: "Produce" },
  zucchini: { days: 7, category: "Produce" },
  "green onion": { days: 7, category: "Produce" },
  asparagus: { days: 4, category: "Produce" },
  corn: { days: 3, category: "Produce" },
  avocado: { days: 5, category: "Produce" },
  strawberry: { days: 5, category: "Produce" },
  blueberry: { days: 10, category: "Produce" },
  raspberry: { days: 3, category: "Produce" },
  grape: { days: 10, category: "Produce" },
  cherry: { days: 7, category: "Produce" },
  apple: { days: 30, category: "Produce" },
  orange: { days: 21, category: "Produce" },
  lemon: { days: 21, category: "Produce" },
  lime: { days: 21, category: "Produce" },
  peach: { days: 4, category: "Produce" },

  // Bakery
  bread: { days: 7, category: "Bakery" },
  tortilla: { days: 30, category: "Bakery" },

  // Condiments (opened, refrigerated)
  mayonnaise: { days: 60, category: "Condiments" },
  mayo: { days: 60, category: "Condiments" },
  ketchup: { days: 180, category: "Condiments" },
  mustard: { days: 365, category: "Condiments" },
  salsa: { days: 14, category: "Condiments" },
  jam: { days: 180, category: "Condiments" },
  "peanut butter": { days: 90, category: "Condiments" },

  // Drinks
  juice: { days: 7, category: "Drinks" },

  // Leftovers (cooked)
  leftover: { days: 4, category: "Leftovers" },
  soup: { days: 4, category: "Leftovers" },
  rice: { days: 5, category: "Leftovers" },
  pasta: { days: 4, category: "Leftovers" },

  // Other
  tofu: { days: 5, category: "Other" },
  "ice cream": { days: 60, category: "Frozen" },
};

const KEYS = Object.keys(FOOD_TYPES);

/** "2% Milk!" -> "milk", "Chicken  Breasts" -> "chicken breasts" */
function normalize(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim();
}

/**
 * Where `key` ends in `text`, matching whole word(s) and allowing a plural,
 * or -1 if it doesn't appear. Padding with spaces makes " milk " match
 * "almond milk" but not "milkshake".
 */
function matchEnd(text: string, key: string): number {
  const forms = [key, `${key}s`, `${key}es`];
  if (key.endsWith("y")) forms.push(`${key.slice(0, -1)}ies`); // berry -> berries
  const padded = ` ${text} `;

  let end = -1;
  for (const form of forms) {
    const start = padded.lastIndexOf(` ${form} `);
    if (start !== -1) end = Math.max(end, start + form.length + 1);
  }
  return end;
}

/**
 * Finds which food a name refers to. When several keys match, the one that
 * ends LAST in the name wins, because in English the last noun says what
 * the thing is: "orange juice" is juice, "strawberry yogurt" is yogurt.
 * If two matches end in the same place, the longer, more specific key wins:
 * "sour cream" over "cream", "ground beef" over "beef".
 */
export function findFoodType(name: string): FoodType | null {
  const text = normalize(name);
  let best: { key: string; end: number } | null = null;

  for (const key of KEYS) {
    const end = matchEnd(text, key);
    if (end === -1) continue;
    if (!best || end > best.end || (end === best.end && key.length > best.key.length)) {
      best = { key, end };
    }
  }
  return best ? FOOD_TYPES[best.key] : null;
}

/** Typical shelf life for an item name, or null if we don't recognise it. */
export function getShelfLifeDays(name: string): number | null {
  return findFoodType(name)?.days ?? null;
}

/** The category an item name belongs in, or null if we don't recognise it. */
export function getCategory(name: string): Category | null {
  return findFoodType(name)?.category ?? null;
}

/**
 * Estimates an expiry date from an item name and purchase date, or returns
 * null if the item isn't in the lookup. Like getExpiryStatus, the date is a
 * parameter: the caller decides what "purchased" means (today for manual
 * adds, the receipt date for the receipt reader).
 */
export function estimateExpiry(
  name: string,
  purchaseDate: DateString,
): DateString | null {
  const days = getShelfLifeDays(name);
  return days === null ? null : addDays(purchaseDate, days);
}

export type ResolvedExpiry = { expiresAt: DateString | null; estimated: boolean };

/**
 * Decides what expiry date to save, and whether it counts as estimated.
 *
 * - The user typed a date -> use it; it's real (not estimated)...
 *   ...unless it's the same estimated date the edit form pre-filled and the
 *   user didn't change it. Then it stays an estimate.
 * - The user left it blank -> estimate from the name and purchase date.
 */
export function resolveExpiry({
  submitted,
  name,
  purchaseDate,
  previous,
}: {
  submitted: DateString | undefined;
  name: string;
  purchaseDate: DateString;
  /** The item's current values, when editing. */
  previous?: ResolvedExpiry;
}): ResolvedExpiry {
  if (submitted) {
    const unchangedEstimate =
      previous?.estimated === true && previous.expiresAt === submitted;
    return { expiresAt: submitted, estimated: unchangedEstimate };
  }

  const estimate = estimateExpiry(name, purchaseDate);
  return { expiresAt: estimate, estimated: estimate !== null };
}
