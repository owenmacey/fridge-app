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
import { Autocomplete } from "./autocomplete";

export type ItemFieldDefaults = {
  name?: string;
  quantity?: number;
  unit?: string | null;
  category?: string | null;
  expires_at?: string | null;
};

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500";
const labelClass = "text-sm font-medium text-zinc-700";
const hintClass = "text-xs text-zinc-500";

export function ItemFields({
  defaults = {},
  expiryHint,
}: {
  defaults?: ItemFieldDefaults;
  /** Shown under the expiry date field. */
  expiryHint: string;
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
      <div className="grid grid-cols-[1fr_5rem_7rem] gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-name`} className={labelClass}>
            Name <span className="text-red-500">*</span>
          </label>
          <Autocomplete
            id={`${id}-name`}
            name="name"
            required
            options={NAME_SUGGESTIONS}
            placeholder="e.g. chicken thighs"
            defaultValue={defaults.name}
            onValueChange={handleNameChange}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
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

        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-unit`} className={labelClass}>
            Unit
          </label>
          <Autocomplete
            id={`${id}-unit`}
            name="unit"
            options={UNIT_SUGGESTIONS}
            placeholder="e.g. pack"
            defaultValue={defaults.unit ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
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

        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-expires`} className={labelClass}>
            Expiry date <span className="font-normal text-zinc-500">(optional)</span>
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
