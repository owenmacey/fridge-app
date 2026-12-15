"use client";

// A text input with our own suggestion dropdown. Nothing shows until the
// user types; then matching options appear below the field.
//
// It follows the WAI-ARIA "combobox" pattern, so keyboards and screen
// readers work: ↑/↓ move through options, Enter picks one, Escape closes the
// list, and the user can always ignore the suggestions and type anything.

import { useId, useState } from "react";
import { filterSuggestionsWithHistory, findMatchStart } from "@/lib/suggest";

type Props = {
  id: string;
  name: string;
  options: readonly string[];
  /** The user's own past entries, ranked; shown before `options`. */
  history?: readonly string[];
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  /** Called whenever the text changes, by typing or by picking an option. */
  onValueChange?: (value: string) => void;
  autoFocus?: boolean;
  /** Phone keyboards: "sentences" starts with a capital letter. */
  autoCapitalize?: "none" | "sentences";
  /** For fields with no visible <label>, like the receipt review rows. */
  ariaLabel?: string;
};

export function Autocomplete({
  id,
  name,
  options,
  history = [],
  defaultValue = "",
  placeholder,
  required,
  className,
  onValueChange,
  autoFocus,
  autoCapitalize,
  ariaLabel,
}: Props) {
  const listId = useId();
  const [value, setValue] = useState(defaultValue);
  // Only open after the user types, so focusing or clicking the field
  // never pops up a list on its own.
  const [open, setOpen] = useState(false);
  // Index of the keyboard-highlighted option, or -1 for none.
  const [active, setActive] = useState(-1);

  const matches = open ? filterSuggestionsWithHistory(history, options, value) : [];
  const showList = matches.length > 0;

  function update(next: string) {
    setValue(next);
    onValueChange?.(next);
  }

  function choose(option: string) {
    update(option);
    setOpen(false);
    setActive(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showList) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault(); // stop the cursor jumping to the end of the text
        setActive((i) => (i + 1) % matches.length);
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => (i <= 0 ? matches.length - 1 : i - 1));
        break;
      case "Enter":
        // Enter picks the highlighted option instead of submitting the form.
        // With nothing highlighted, Enter submits as usual.
        if (active >= 0) {
          e.preventDefault();
          choose(matches[active]);
        }
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        setActive(-1);
        break;
    }
  }

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        value={value}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        autoFocus={autoFocus}
        autoCapitalize={autoCapitalize}
        aria-label={ariaLabel}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => {
          update(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => setOpen(false)}
        className={className}
      />

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl bg-white py-1 shadow-[0_8px_30px_rgb(20_25_30/0.18)]"
        >
          {matches.map((option, i) => (
            <li
              key={option}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown would normally blur the input (closing the list
              // before the click lands); preventDefault keeps focus put.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(option)}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-3.5 py-2 text-[15px] text-ink ${
                i === active ? "bg-shelf" : ""
              }`}
            >
              <Highlighted text={option} query={value} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Shows the option with the part the user typed in bold. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const start = findMatchStart(text, query);
  if (start === -1) return <>{text}</>;
  const end = start + query.trim().length;
  return (
    <>
      {text.slice(0, start)}
      <strong className="font-bold">{text.slice(start, end)}</strong>
      {text.slice(end)}
    </>
  );
}
