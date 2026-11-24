"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [["/dashboard", "My codes"], ["/dashboard/new", "New code"], ["/dashboard/analytics", "Analytics"], ["/dashboard/billing", "Plan & billing"], ["/dashboard/settings", "Settings"]] as const;

export function DashNav() {
  const p = usePathname();
  return (
    <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto md:flex-col">
      {LINKS.map(([href, l]) => {
        const on = href === "/dashboard" ? p === href || p.startsWith("/dashboard/codes") : p.startsWith(href);
        return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`whitespace-nowrap border-l-2 px-3 py-1.5 text-sm ${on ? "border-accent font-semibold text-ink" : "border-transparent text-muted hover:text-ink"}`}>{l}</Link>;
      })}
    </nav>
  );
}
