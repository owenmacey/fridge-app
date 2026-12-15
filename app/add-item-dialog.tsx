"use client";

// The "Add item" popup. It uses the browser's own <dialog> element, which
// greys out the page behind it, traps keyboard focus inside, and closes
// on Escape, all built in.
//
// The buttons are real links to /items/new, so without JavaScript they
// still work (as a full page). With JavaScript, clicking opens the popup.
// Any <AddItemButton> on the page (the header, the empty fridge) opens the
// same popup by sending a browser event that the dialog listens for.

import { useActionState, useEffect, useRef, useState } from "react";
import { addItemFromDialog, type AddItemState } from "./items/actions";
import { ItemFields } from "./items/item-fields";
import { PlusIcon, outlineButton, primaryButton } from "./components/ui";

const INITIAL: AddItemState = { error: null, added: 0 };
const DIALOG_ID = "add-item-dialog";
const OPEN_EVENT = "fifo:open-add-item";

/** A link to the add page that opens the popup instead, once it's ready. */
export function AddItemButton({
  className,
  children,
}: {
  className: string;
  children?: React.ReactNode;
}) {
  return (
    <a
      href="/items/new"
      onClick={(event) => {
        // If the popup isn't on the page yet, just follow the link.
        if (!document.getElementById(DIALOG_ID)) return;
        event.preventDefault();
        window.dispatchEvent(new Event(OPEN_EVENT));
      }}
      className={className}
    >
      {children ?? (
        <>
          <PlusIcon />
          Add item
        </>
      )}
    </a>
  );
}

export function AddItemDialog({ pastNames = [] }: { pastNames?: readonly string[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(addItemFromDialog, INITIAL);
  // An old error shouldn't greet you the next time the popup opens.
  const [hideError, setHideError] = useState(false);

  // After a successful add, close. (The form is keyed on `added`, so it
  // also comes back empty next time.)
  useEffect(() => {
    if (state.added > 0) dialogRef.current?.close();
  }, [state.added]);

  useEffect(() => {
    function open() {
      setHideError(true);
      dialogRef.current?.showModal();
    }
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  const close = () => dialogRef.current?.close();

  return (
    <>
      <AddItemButton className={`${primaryButton} max-md:hidden`} />
      {/* On phones: a round button where a thumb can reach it. */}
      <AddItemButton className="fixed right-4 bottom-5 z-20 inline-flex h-14 items-center gap-2 rounded-full bg-ink px-5 text-base font-bold text-white shadow-[0_8px_24px_rgb(0_0_0/0.3)] md:hidden">
        <PlusIcon className="size-5" />
        Add item
      </AddItemButton>

      <dialog
        ref={dialogRef}
        id={DIALOG_ID}
        aria-labelledby="add-item-title"
        // Clicking the grey area outside the box closes it. The click lands
        // on the <dialog> itself only when it's outside the inner content.
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="mx-auto mt-auto mb-0 w-full max-w-none rounded-t-[22px] bg-shelf text-ink backdrop:bg-black/45 md:m-auto md:w-[min(560px,calc(100vw-48px))] md:rounded-[18px]"
      >
        <form
          key={state.added}
          action={formAction}
          onSubmit={() => setHideError(false)}
          className="flex max-h-[90dvh] flex-col gap-5 overflow-y-auto p-5 pb-8 md:max-h-none md:overflow-visible md:p-6"
        >
          <h2 id="add-item-title" className="font-label text-[28px] leading-none font-bold tracking-wide">
            Add item
          </h2>

          {state.error && !hideError && (
            <p role="alert" className="rounded-xl bg-expired-tint px-4 py-3 text-sm font-medium text-expired-ink">
              {state.error}
            </p>
          )}

          <ItemFields
            expiryHint="Leave it blank and FIFO estimates it from the name."
            autoFocusName
            pastNames={pastNames}
          />

          <div className="flex gap-3">
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? "Adding…" : "Add item"}
            </button>
            <button type="button" onClick={close} className={`${outlineButton} h-12`}>
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
