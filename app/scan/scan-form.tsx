"use client";

// Picking the photo, shrinking it, sending it, then handing what came back
// to the review screen. It's a Client Component because the shrinking
// happens in the browser (canvas), before anything is uploaded.

import { startTransition, useActionState, useEffect, useState } from "react";
import { scanReceipt, type ScanState } from "./actions";
import { prepareReceiptPhoto } from "./compress-image";
import { ReviewList } from "./review-list";
import { CameraIcon, outlineButton, primaryButton } from "@/app/components/ui";

const INITIAL: ScanState = { error: null, receipt: null, today: null };

export function ScanForm({ pastNames = [] }: { pastNames?: readonly string[] }) {
  const [state, formAction, sending] = useActionState(scanReceipt, INITIAL);
  const [shrinking, setShrinking] = useState(false);
  // A problem found in the browser, before anything was sent.
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  // Desktop: a photo is being dragged over the drop area.
  const [dragging, setDragging] = useState(false);
  // For the "12s" counter while the model reads.
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  // Counts scans, so each new result gets a fresh review screen.
  const [scanCount, setScanCount] = useState(0);
  // "Scan another" hides the current result and shows the buttons again.
  const [dismissed, setDismissed] = useState(false);

  // A preview URL points at a file held in memory; release it when it's
  // replaced or the page closes, or the memory is never freed.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  // Tick once a second while busy, so the counter moves.
  const busy = shrinking || sending;
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [busy]);

  // A photo dropped just outside the drop area would make the browser
  // leave the page to show it. Cancel that everywhere on this page.
  useEffect(() => {
    const ignore = (event: DragEvent) => event.preventDefault();
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);

  function handlePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const photo = event.target.files?.[0];
    // Clear the input so picking the same photo again still counts as a change.
    event.target.value = "";
    if (photo) scan(photo);
  }

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setDragging(false);
    const photo = event.dataTransfer.files[0];
    if (photo && !busy) scan(photo);
  }

  /** Shared by the buttons and drag-and-drop. */
  async function scan(photo: File) {
    setPhotoError(null);
    setDismissed(false);
    setScanCount((count) => count + 1);
    setStartedAt(Date.now());
    setNow(Date.now());
    setShrinking(true);
    const prepared = await prepareReceiptPhoto(photo);
    setShrinking(false);
    if (!prepared.ok) {
      setPhotoError(prepared.error);
      return;
    }

    setPreview(URL.createObjectURL(prepared.file));
    const data = new FormData();
    data.set("receipt", prepared.file);
    // We call the action ourselves rather than through <form action>, so it
    // has to be wrapped in a transition for `sending` to update.
    startTransition(() => formAction(data));
  }

  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const error = photoError ?? (busy ? null : state.error);
  const receipt = busy || photoError || dismissed ? null : state.receipt;

  return (
    <div className="flex flex-col gap-5">
      {/* While reviewing, the photo buttons step aside; "Scan another"
          brings them back. */}
      {!receipt && (
        <>
          {/* On desktop the whole card is a drop area. Phones have no
              drag-and-drop, so they get the two buttons only. */}
          <div
            onDragOver={(event) => {
              event.preventDefault(); // without this, the browser refuses the drop
              if (!busy) setDragging(true);
            }}
            onDragLeave={(event) => {
              // dragleave also fires when moving over a child element; only
              // count it when the pointer really leaves the card.
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
            }}
            onDrop={handleDrop}
            className={`flex flex-col gap-3 rounded-[18px] bg-shelf p-5 transition-colors sm:flex-row md:flex-col md:items-center md:gap-4 md:border-2 md:border-dashed md:px-6 md:py-10 ${
              dragging ? "md:border-ink md:bg-white/70" : "md:border-rule"
            }`}
          >
            <p className="text-center font-semibold max-md:hidden">
              {dragging ? "Drop to scan" : "Drag a receipt photo here"}
            </p>
            <p className="-mt-2 text-sm text-muted max-md:hidden">or</p>
            {/* On phones: open the camera directly. Desktop browsers ignore
                `capture`, so this button is hidden there. */}
            <PhotoButton
              label="Take photo"
              capture
              disabled={busy}
              onChange={handlePhoto}
              className={`${primaryButton} sm:flex-1 md:hidden`}
            />
            <PhotoButton
              label="Choose photo"
              disabled={busy}
              onChange={handlePhoto}
              className={`${outlineButton} h-12 max-md:bg-white/40 sm:flex-1 md:flex-none`}
            />
          </div>
        </>
      )}

      <div aria-live="polite" className="contents">
        {busy && (
          <div className="flex items-center gap-4 rounded-[18px] bg-shelf p-4">
            {preview && (
              // A local preview of the photo being read; next/image is for
              // files served by the site, not one held in the browser.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-20 w-14 rounded-md object-cover" />
            )}
            {/* The spinner stops for people who turn off animations in
                their system settings; the counter still shows progress. */}
            <span
              aria-hidden="true"
              className="size-7 shrink-0 animate-spin rounded-full border-[3px] border-rule border-t-ink motion-reduce:animate-none"
            />
            <div>
              <p className="font-semibold">{shrinking ? "Preparing photo…" : "Reading receipt…"}</p>
              {sending && <p className="text-sm text-muted tabular-nums">{seconds}s</p>}
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-expired-tint px-4 py-3 text-sm font-medium text-expired-ink">
            {error}
          </p>
        )}

        {receipt && state.today && (
          <ReviewList
            // A new key on each scan starts the review screen afresh,
            // instead of keeping the last receipt's edits.
            key={scanCount}
            receipt={receipt}
            today={state.today}
            pastNames={pastNames}
            onScanAnother={() => setDismissed(true)}
          />
        )}
      </div>
    </div>
  );
}

/**
 * A file input dressed as a button. The real <input> is visually hidden
 * but still inside the <label>, so a tap or click on the label opens it,
 * and keyboards and screen readers still reach it.
 */
function PhotoButton({
  label,
  capture = false,
  disabled,
  onChange,
  className,
}: {
  label: string;
  capture?: boolean;
  disabled: boolean;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  className: string;
}) {
  return (
    <label
      className={`${className} cursor-pointer has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:disabled]:pointer-events-none has-[input:disabled]:opacity-60`}
    >
      <CameraIcon />
      {label}
      <input
        type="file"
        accept="image/*"
        // "environment" means the camera facing away from you.
        capture={capture ? "environment" : undefined}
        disabled={disabled}
        onChange={onChange}
        className="sr-only"
      />
    </label>
  );
}
