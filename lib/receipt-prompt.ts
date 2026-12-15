// The instructions sent to the model with every receipt photo. Kept in its
// own file so it can be tuned without touching any code.
//
// When you change the wording, bump RECEIPT_PROMPT_VERSION, so you can tell
// which prompt produced which results when you compare scans later.
//
// The answer's SHAPE is set by receiptModelSchema (receipt-schema.ts), and
// each field's description there is sent along too. This prompt covers the
// judgement calls the shape can't: what counts as an item, how to read
// abbreviations, and which category to pick.

import { CATEGORIES } from "./catalog";

// 1: first version.
// 2: shelf-stable food goes in the new Pantry category instead of Other.
export const RECEIPT_PROMPT_VERSION = 2;

export const RECEIPT_PROMPT = `You read photos of grocery receipts for a fridge inventory app used in Canada.

List every product line the shopper bought.

Skip lines that are not products: subtotal, total, tax (HST, GST, PST), payment, change, points, coupons, discounts, savings, bottle deposits and environmental fees. If a discount line follows a product, keep the product and ignore the discount.

Names:
- Expand abbreviations into the plain name a person would write on a shopping list: "GV WHL MLK 2%" is "2% milk", "PC FREE RUN LG EGGS" is "Large eggs", "BNLS SKNLS CHKN BRST" is "Boneless skinless chicken breast".
- Drop store-brand codes such as GV, PC, NN, KS and MM. Keep a brand only when it is part of what people call the product, such as "Kraft mac and cheese".
- Receipts may be bilingual or in French. Always write the name in English.
- Write names in lowercase, except for brand names.

Quantities:
- "2 @ 3.99" or a line printed twice means quantity 2.
- Items sold by weight use the weight as the quantity and its unit, such as 0.62 and "kg".
- Otherwise quantity is 1 and unit is null.

Categories: choose exactly one of ${CATEGORIES.join(", ")}.
- Frozen: anything sold frozen, including frozen meat and vegetables.
- Leftovers: never; nothing on a receipt is a leftover.
- Pantry: shelf-stable food that doesn't need the fridge until opened: dry pasta, rice, cereal, granola, flour, canned goods, peanut butter, chips, chocolate, candy, gum, snacks.
- Other: food that fits nowhere else, and every non-food item.

isFood is false for anything that is not eaten or drunk: cleaning supplies, paper products, toiletries, pet food, bags.

If a line is too blurry or cut off to read, leave it out rather than guess. If there is no receipt in the photo, return an empty items list.`;
