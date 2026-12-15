"use client";

// "Toss all N" with a confirm step. Tossing is permanent and can clear a lot
// at once, so the first click only asks; the second click does it.

import { useState } from "react";

export function TossAllButton({ count, onConfirm }: { count: number; onConfirm: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const noun = count === 1 ? "item" : "items";

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="ml-auto inline-flex h-9 items-center rounded-lg border-[1.5px] border-expired-ink px-3 text-sm font-semibold text-expired-ink transition-colors hover:bg-white/50"
      >
        Toss all {count}
      </button>
    );
  }

  return (
    <div className="ml-auto flex items-center gap-2" role="group" aria-label="Confirm toss all">
      <span className="text-sm font-semibold text-expired-ink">
        Toss {count} {noun}?
      </span>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold text-ink hover:bg-white/50"
      >
        Cancel
      </button>
      <button
        type="button"
        autoFocus
        onClick={() => {
          setConfirming(false);
          onConfirm();
        }}
        className="inline-flex h-9 items-center rounded-lg bg-expired px-3 text-sm font-bold text-white transition-colors hover:bg-expired-ink"
      >
        Toss {count}
      </button>
    </div>
  );
}
