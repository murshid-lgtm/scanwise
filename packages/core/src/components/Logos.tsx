import { BRAND, MENU_BRAND } from "@core/lib/brand";

/** Scanwise mark: a QR finder corner. */
export function ScanwiseMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <rect width="28" height="28" rx="9" fill="#18181b" />
      <rect x="6" y="6" width="16" height="16" rx="5" fill="none" stroke="#fff" strokeWidth="2.6" />
      <rect x="10.5" y="10.5" width="7" height="7" rx="2" fill="#c8f031" />
    </svg>
  );
}

/** Tablewise mark: the same tile, with a round table for two seen from above. */
export function TablewiseMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <rect width="28" height="28" rx="9" fill="#18181b" />
      <circle cx="14" cy="14" r="6.6" fill="none" stroke="#fff" strokeWidth="2.6" />
      <circle cx="14" cy="14" r="2.9" fill="#c8f031" />
      <rect x="2.9" y="10" width="2.5" height="8" rx="1.25" fill="#fff" />
      <rect x="22.6" y="10" width="2.5" height="8" rx="1.25" fill="#fff" />
    </svg>
  );
}

export function ScanwiseWordmark({ className = "" }: { className?: string }) {
  return <span className={`flex items-center gap-2 ${className}`}><ScanwiseMark className="size-7" /><span className="display-sm text-xl">{BRAND.name}</span></span>;
}
export function TablewiseWordmark({ className = "" }: { className?: string }) {
  return <span className={`flex items-center gap-2 ${className}`}><TablewiseMark className="size-7" /><span className="display-sm text-xl">{MENU_BRAND.name}</span></span>;
}
