// Small presentational pieces shared by every page.

import Link from "next/link";
import type { ExpiryStatus } from "@/lib/expiry";

/** The FIFO wordmark: the last O is a day-dot sticker. */
export function Wordmark({ className = "text-[32px]" }: { className?: string }) {
  return (
    // items-baseline puts the bottom of the dot on the letters' baseline, and
    // 1cap (the height of a capital letter in this font) makes it exactly as
    // tall as "FIF", so the "O" lines up top and bottom.
    <span className={`inline-flex items-baseline font-label font-extrabold leading-none tracking-wide ${className}`}>
      <span aria-hidden="true">FIF</span>
      <span
        aria-hidden="true"
        className="inline-block size-[1cap] shrink-0 rounded-full border-2 border-ink bg-soon"
      />
      <span className="sr-only">FIFO</span>
    </span>
  );
}

/** Page header: the wordmark (a link home) and whatever goes on the right. */
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-between gap-4 sm:h-[76px]">
      <Link href="/" className="rounded-md">
        <Wordmark />
      </Link>
      {children}
    </header>
  );
}

// Complete class strings, so Tailwind can find them in the source.
const DOT_COLORS: Record<ExpiryStatus, string> = {
  expired: "bg-expired text-white day-dot-expired",
  "use-soon": "bg-soon text-ink",
  fresh: "bg-fresh text-white",
  unknown: "bg-undated text-ink",
};

/** The round sticker: weekday it expires on, coloured by status. */
export function DayDot({
  status,
  weekday,
  estimated,
  label,
  className = "",
}: {
  status: ExpiryStatus;
  /** "TUE", or null when there's no date. */
  weekday: string | null;
  estimated: boolean;
  /** What a screen reader says instead of the abbreviation. */
  label: string;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`day-dot ${DOT_COLORS[status]} ${estimated ? "day-dot-estimated" : ""} ${className}`}
    >
      <span aria-hidden="true">{weekday ?? "—"}</span>
    </span>
  );
}

/** The small plain dot used in compact rows. Hollow means estimated. */
export function SmallDot({ status, estimated }: { status: ExpiryStatus; estimated: boolean }) {
  const solid: Record<ExpiryStatus, string> = {
    expired: "bg-expired",
    "use-soon": "bg-soon",
    fresh: "bg-fresh",
    unknown: "bg-undated",
  };
  const ring: Record<ExpiryStatus, string> = {
    expired: "border-[2.5px] border-expired",
    "use-soon": "border-[2.5px] border-soon",
    fresh: "border-[2.5px] border-fresh",
    unknown: "border-[2.5px] border-undated",
  };
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-3.5 shrink-0 rounded-full ${estimated ? ring[status] : solid[status]}`}
    />
  );
}

export function PlusIcon({ className = "size-[18px]" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function ChevronIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={`chevron size-[18px] shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function TrashIcon({ className = "size-[18px]" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  );
}

export function CheckIcon({ className = "size-[18px]" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function CameraIcon({ className = "size-[18px]" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

// Shared button looks.
export const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-[15px] font-bold text-white transition-colors hover:bg-black disabled:opacity-60";
export const outlineButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border-[1.5px] border-ink px-4 text-sm font-semibold text-ink transition-colors hover:bg-white/50";
/** Small buttons on a label: "Tossed", "Still good", "Used". */
export const miniButton =
  "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border-[1.5px] border-ink/75 bg-white/35 px-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-white/80";
export const inputClass =
  "w-full rounded-xl border-[1.5px] border-rule bg-white px-3.5 py-2.5 text-[15px] text-ink outline-none transition-colors focus:border-ink";
/** Smaller fields for dense rows, like the receipt review list. */
export const compactInputClass =
  "w-full rounded-lg border-[1.5px] border-rule bg-white px-2.5 py-2 text-sm text-ink outline-none transition-colors focus:border-ink";
export const labelClass = "text-sm font-semibold text-ink";
export const hintClass = "text-[13px] text-muted";
