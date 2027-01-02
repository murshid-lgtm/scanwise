"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUi } from "@core/lib/ui-i18n";

const TABS: [string, string][] = [
  ["", "Overview"], ["/menu", "Menu"], ["/tables", "Tables & QR"], ["/online", "Online & bookings"], ["/offers", "Offers"], ["/feedback", "Feedback"], ["/insights", "Insights"],
  ["/staff", "Staff"], ["/inventory", "Stock"], ["/expenses", "Expenses"], ["/reports", "Reports"], ["/closes", "Day close"], ["/messages", "Messages"], ["/settings", "Settings"],
];

export function RestNav({ rid }: { rid: string }) {
  const p = usePathname();
  const t = useUi();
  const base = `/restaurants/${rid}`;
  return (
    <nav aria-label="Restaurant" className="-mx-1 flex gap-1 overflow-x-auto rounded-full bg-white p-1 text-sm ring-1 ring-border print:hidden">
      {TABS.map(([href, label]) => {
        const full = base + href;
        const on = href === "" ? p === base : p.startsWith(full);
        return <Link key={href} href={full} aria-current={on ? "page" : undefined} className={`whitespace-nowrap rounded-full px-4 py-2 font-medium transition-colors ${on ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>{t(label)}</Link>;
      })}
    </nav>
  );
}
