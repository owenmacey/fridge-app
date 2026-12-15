"use client";

// The fields shared by the "add item" and "edit item" forms. The <form> and
// its submit button stay in each page, so this works with any server action.
//
// It's a Client Component for one reason: filling in the category while the
// user types a name needs state in the browser, and so do the suggestion
// dropdowns (see autocomplete.tsx).

import { useId, useState } from "react";
import { CATEGORIES, NAME_SUGGESTIONS, UNIT_SUGGESTIONS } from "@/lib/catalog";
import { getCategory } from "@/lib/shelf-life";
import { capitalizeFirst } from "@/lib/text";
import { Autocomplete } from "./autocomplete";
import { hintClass, inputClass, labelClass } from "@/app/components/ui";

export type ItemFieldDefaults = {
  name?: string;
  quantity?: number;
  unit?: string | null;
  category?: string | null;
  expires_at?: string | null;
};

// Suggestions are stored lowercase for matching; show them the way they'll
// be saved. Also used by the receipt review screen.
export const NAME_OPTIONS = NAME_SUGGESTIONS.map(capitalizeFirst);

export function ItemFields({
  defaults = {},
  expiryHint,
  autoFocusName = false,
  pastNames = [],
}: {
  defaults?: ItemFieldDefaults;
  /** Shown under the expiry date field. */
  expiryHint: string;
  /** Put the cursor in the name field straight away (used by the popup). */
  autoFocusName?: boolean;
  /** Names the user has added before, most often first; suggested first. */
  pastNames?: readonly string[];
}) {
  // useId gives ids that are unique on the page and identical on the server
  // and in the browser, so labels and datalists stay connected after hydration.
  const id = useId();

  const [category, setCategory] = useState(defaults.category ?? "");
  // Once the user picks a category themselves, stop overriding it.
  const [categoryTouched, setCategoryTouched] = useState(Boolean(defaults.category));

  function handleNameChange(name: string) {
    if (!categoryTouched) setCategory(getCategory(name) ?? "");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-3 sm:grid-cols-[minmax(0,1fr)_5.5rem_8rem]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-name`} className={labelClass}>
            Name
          </label>
          <Autocomplete
            id={`${id}-name`}
            name="name"
            required
            options={NAME_OPTIONS}
            history={pastNames}
            autoFocus={autoFocusName}
            autoCapitalize="sentences"
            placeholder="e.g. chicken thighs"
            defaultValue={defaults.name}
            onValueChange={handleNameChange}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-quantity`} className={labelClass}>
            Quantity
          </label>
          <input
            id={`${id}-quantity`}
            name="quantity"
            type="number"
            min="0.1"
            step="any"
            placeholder="1"
            defaultValue={defaults.quantity}
            className={inputClass}
          />
        </div>

        <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
          <label htmlFor={`${id}-unit`} className={labelClass}>
            Unit
          </label>
          <Autocomplete
            id={`${id}-unit`}
            name="unit"
            options={UNIT_SUGGESTIONS}
            autoCapitalize="none"
            placeholder="e.g. pack"
            defaultValue={defaults.unit ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-category`} className={labelClass}>
            Category
          </label>
          <select
            id={`${id}-category`}
            name="category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setCategoryTouched(true);
            }}
            className={inputClass}
          >
            <option value="">Choose a category…</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <p className={hintClass}>Filled in from the name when we recognise it.</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-expires`} className={labelClass}>
            Expiry date <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id={`${id}-expires`}
            name="expires_at"
            type="date"
            defaultValue={defaults.expires_at ?? ""}
            className={inputClass}
          />
          <p className={hintClass}>{expiryHint}</p>
        </div>
      </div>
    </div>
  );
}
