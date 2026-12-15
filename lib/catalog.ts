// Fixed lists the item form offers. Pure data, safe to import from both
// server and client code.

/**
 * Categories the user picks from. Stored as plain text in items.category,
 * so adding one needs no database change. The order here is the order of
 * the shelves on the home page.
 */
export const CATEGORIES = [
  "Produce",
  "Dairy & eggs",
  "Meat & seafood",
  "Deli",
  "Bakery",
  "Condiments",
  "Drinks",
  "Leftovers",
  "Frozen",
  // Shelf-stable food. Not urgent, but recipes will need to know it's there.
  "Pantry",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

/**
 * Names suggested in the name field's dropdown. Every one of these must be
 * recognised by the shelf-life lookup (a test checks this), so picking a
 * suggestion always gives an expiry estimate and a category.
 */
export const NAME_SUGGESTIONS = [
  // Dairy & eggs
  "2% milk", "whole milk", "skim milk", "almond milk", "oat milk", "chocolate milk",
  "whipping cream", "sour cream", "cream cheese", "greek yogurt", "plain yogurt",
  "cheddar cheese", "mozzarella cheese", "parmesan cheese", "cottage cheese",
  "butter", "eggs",
  // Meat & seafood
  "chicken breast", "chicken thighs", "chicken wings", "whole chicken", "ground chicken",
  "ground beef", "ground turkey", "turkey breast", "steak", "pork chops", "bacon",
  "sausages", "salmon", "fish fillets", "shrimp",
  // Deli
  "ham", "salami", "hot dogs", "hummus",
  // Produce
  "lettuce", "romaine lettuce", "spinach", "kale", "broccoli", "cauliflower", "cabbage",
  "carrots", "baby carrots", "celery", "cucumber", "tomatoes", "cherry tomatoes",
  "bell peppers", "mushrooms", "zucchini", "green onions", "asparagus", "corn",
  "avocados", "bagged salad", "strawberries", "blueberries", "raspberries", "grapes",
  "cherries", "apples", "oranges", "lemons", "limes", "peaches",
  // Bakery
  "bread", "tortillas",
  // Condiments
  "mayonnaise", "ketchup", "mustard", "salsa", "jam", "peanut butter",
  // Drinks
  "orange juice", "apple juice",
  // Leftovers
  "leftovers", "soup", "cooked rice", "pasta",
  // Other
  "tofu", "ice cream",
];

/** Units suggested in the unit field's dropdown (the user can still type any). */
export const UNIT_SUGGESTIONS = [
  "pcs", "g", "kg", "ml", "L", "lb", "oz", "pack", "dozen",
  "bottle", "carton", "bag", "box", "can", "jar", "bunch", "head",
];
