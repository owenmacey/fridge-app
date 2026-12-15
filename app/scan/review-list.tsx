"use client";

// The review screen: everything the model found, editable, with nothing
// saved until "Add N items". The model is good but not perfect (it can't
// know what "SUNSET HOTHOUSE" is), and a wrong item in the fridge is worse
// than a few seconds of checking, so a person always has the last word.

import { useState, useTransition } from "react";
import { saveReceiptItems } from "./actions";
import { Autocomplete } from "@/app/items/autocomplete";
import { NAME_OPTIONS } from "@/app/items/item-fields";
import { CATEGORIES, UNIT_SUGGESTIONS, type Category } from "@/lib/catalog";
import { getExpiryStatus } from "@/lib/expiry";
import { formatWeekdayMonthDay, formatWeekdayShort, type DateString } from "@/lib/dates";
import { rowExpiry, toReviewRows, type ReceiptSave, type ReviewRow } from "@/lib/receipt-review";
import type { Receipt } from "@/lib/receipt-schema";
import {
  DayDot,
  compactInputClass,
  hintClass,
  inputClass,
  labelClass,
  outlineButton,
  primaryButton,
} from "@/app/components/ui";

export function ReviewList({
  receipt,
  today,
  pastNames,
  onScanAnother,
}: {
  receipt: Receipt;
  today: DateString;
  /** The user's own past item names, suggested first, as in the add form. */
  pastNames: readonly string[];
  onScanAnother: () => void;
}) {
  // Computed once from the scan; after that the user's edits are the truth.
  const [rows, setRows] = useState(() => toReviewRows(receipt.items));
  const [purchaseDate, setPurchaseDate] = useState(receipt.purchaseDate ?? today);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const count = rows.filter((row) => row.checked).length;

  function update(key: string, change: Partial<ReviewRow>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)));
  }

  function save(event: React.FormEvent) {
    event.preventDefault(); // stay on the page; the action decides where to go
    setError(null);
    // Only ticked rows, and a date only where the user picked one: the
    // server works out the estimates itself.
    const payload: ReceiptSave = {
      purchaseDate,
      items: rows
        .filter((row) => row.checked)
        .map((row) => ({
          name: row.name,
          quantity: row.quantity,
          unit: row.unit || null,
          category: row.category,
          expiresAt: row.expiryOverride,
        })),
    };
    startSaving(async () => {
      // On success the action redirects to the fridge, so we only get here
      // with an error.
      const result = await saveReceiptItems(payload);
      setError(result.error);
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <section className="rounded-[18px] bg-shelf p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-label text-[24px] leading-none font-bold tracking-wide">Check your items</h2>
            {receipt.storeName && <p className="mt-1.5 text-sm text-muted">{receipt.storeName}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="purchase-date" className={labelClass}>
              Bought
            </label>
            <input
              id="purchase-date"
              type="date"
              required
              max={today}
              value={purchaseDate}
              onChange={(event) => setPurchaseDate(event.target.value || today)}
              className={`${inputClass} w-auto`}
            />
          </div>
        </div>

        <ul className="mt-4 divide-y divide-rule">
          {rows.map((row) => (
            <ReviewItem
              key={row.key}
              row={row}
              purchaseDate={purchaseDate}
              today={today}
              pastNames={pastNames}
              onChange={(change) => update(row.key, change)}
            />
          ))}
        </ul>
      </section>

      {/* Stays in reach at the bottom of the screen while scrolling a
          long receipt. */}
      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-[18px] bg-shelf p-3 shadow-[0_8px_24px_rgb(20_25_30/0.18)]">
        {error && (
          <p role="alert" className="rounded-xl bg-expired-tint px-4 py-3 text-sm font-medium text-expired-ink">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button type="submit" disabled={count === 0 || saving} className={`${primaryButton} flex-1`}>
            {saving ? "Adding…" : `Add ${count} ${count === 1 ? "item" : "items"}`}
          </button>
          <button type="button" onClick={onScanAnother} disabled={saving} className={`${outlineButton} h-12`}>
            Scan another
          </button>
        </div>
      </div>
    </form>
  );
}

function ReviewItem({
  row,
  purchaseDate,
  today,
  pastNames,
  onChange,
}: {
  row: ReviewRow;
  purchaseDate: DateString;
  today: DateString;
  pastNames: readonly string[];
  onChange: (change: Partial<ReviewRow>) => void;
}) {
  // Recomputed on every edit: renaming "Chips" to "Salsa" or changing the
  // purchase date moves the estimate straight away.
  const expiry = rowExpiry(row, purchaseDate);
  const label = row.name || "this item";

  return (
    <li className={`flex gap-3 py-4 transition-opacity ${row.checked ? "" : "opacity-55"}`}>
      <input
        type="checkbox"
        checked={row.checked}
        onChange={(event) => onChange({ checked: event.target.checked })}
        aria-label={`Add ${label}`}
        className="mt-3.5 size-5 shrink-0 accent-ink"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            {/* The same suggestions as the add form: your own past names
                first, then the built-in list. */}
            <Autocomplete
              id={`review-name-${row.key}`}
              name="name"
              options={NAME_OPTIONS}
              history={pastNames}
              defaultValue={row.name}
              onValueChange={(name) => onChange({ name })}
              ariaLabel="Name"
              autoCapitalize="sentences"
              className={`${inputClass} font-semibold`}
            />
            <p className="mt-1 truncate text-[12px] text-muted">
              {row.isFood ? row.receiptText : `${row.receiptText} · not food`}
            </p>
          </div>
          <DayDot
            status={getExpiryStatus(expiry.expiresAt, today)}
            weekday={expiry.expiresAt && formatWeekdayShort(expiry.expiresAt)}
            estimated={expiry.estimated}
            label={
              expiry.expiresAt
                ? `Expires ${formatWeekdayMonthDay(expiry.expiresAt)}${expiry.estimated ? ", estimated" : ""}`
                : "No expiry date"
            }
            className="size-11 shrink-0 text-[13px]"
          />
        </div>

        <div className="grid grid-cols-[4.25rem_4.5rem_minmax(0,1fr)] gap-2 sm:grid-cols-[4.5rem_5rem_minmax(0,1fr)_9.5rem]">
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            placeholder="1"
            value={row.quantity ?? ""}
            onChange={(event) =>
              onChange({ quantity: event.target.value === "" ? null : Number(event.target.value) })
            }
            aria-label={`Quantity of ${label}`}
            // Hide the browser's up/down arrows: they eat the narrow
            // field's width and are no help for weights like 0.285.
            className={`${compactInputClass} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
          />
          <Autocomplete
            id={`review-unit-${row.key}`}
            name="unit"
            options={UNIT_SUGGESTIONS}
            defaultValue={row.unit}
            onValueChange={(unit) => onChange({ unit })}
            placeholder="unit"
            autoCapitalize="none"
            ariaLabel={`Unit for ${label}`}
            className={compactInputClass}
          />
          <select
            value={row.category}
            onChange={(event) => onChange({ category: event.target.value as Category })}
            aria-label={`Category of ${label}`}
            className={compactInputClass}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <div className="col-span-3 flex items-center gap-2 sm:col-span-1">
            <input
              type="date"
              // Shows the estimate until the user picks their own date.
              // Clearing the field goes back to the estimate.
              value={expiry.expiresAt ?? ""}
              onChange={(event) => onChange({ expiryOverride: event.target.value || null })}
              aria-label={`Expiry date of ${label}`}
              className={compactInputClass}
            />
            <span className={`${hintClass} w-16 shrink-0 sm:hidden`}>
              {expiry.estimated ? "Estimated" : expiry.expiresAt ? "Your date" : "No date"}
            </span>
          </div>
        </div>
      </div>
    </li>
  );
}
