import type { QrType } from "@/lib/qr/types";

// Simple line icons drawn for this project (24px grid, stroke = currentColor).
const P: Record<QrType, string> = {
  url: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  text: "M5 6h14M5 11h14M5 16h9",
  wifi: "M3 9a13 13 0 0 1 18 0M6 12.5a8.5 8.5 0 0 1 12 0M9 16a4 4 0 0 1 6 0M12 19.5h.01",
  whatsapp: "M4 20l1.3-4A8 8 0 1 1 8 18.7zM9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2z",
  email: "M4 6h16v12H4zM4 7l8 6 8-6",
  phone: "M6 3h3l1.5 5-2 1.5a11 11 0 0 0 6 6l1.5-2 5 1.5v3a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z",
  sms: "M4 5h16v11H9l-5 4zM8 10h8M8 13h5",
  maps: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  vcard: "M3 5h18v14H3zM9 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5.5 16a3.5 3.5 0 0 1 7 0M15 9h4M15 13h3",
};
export function TypeIcon({ type, className = "size-5" }: { type: QrType; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={P[type]} />
    </svg>
  );
}
export function Logo({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--color-accent)" />
      <rect x="7" y="7" width="8" height="8" rx="2.5" fill="#fff" />
      <rect x="17" y="7" width="8" height="8" rx="4" fill="#fff" opacity=".75" />
      <rect x="7" y="17" width="8" height="8" rx="4" fill="#fff" opacity=".75" />
      <path d="M18 18h3v3h-3zM21.5 21.5H25V25h-3.5z" fill="#fff" />
    </svg>
  );
}
