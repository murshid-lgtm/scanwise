"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "../icons";

export type Tab = { href: string; label: string; icon: IconName; /** paths that also light this tab */ match?: string[]; exact?: boolean; primary?: boolean };

/** Bottom tabs on phones, like a native app. Hidden from lg up, where the sidebar takes over. */
export function TabBar({ tabs }: { tabs: Tab[] }) {
  const path = usePathname();
  const on = (t: Tab) => [t.href, ...(t.match ?? [])].some((h) => (t.exact ? path === h : path === h || path.startsWith(`${h}/`)));
  // the most specific match wins, so /restaurants/x/menu lights Menu, not Overview
  const active = tabs.filter(on).sort((a, b) => b.href.length - a.href.length)[0];
  return (
    <nav aria-label="Main" className="tabbar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 backdrop-blur-xl lg:hidden print:hidden">
      <ul className="mx-auto grid max-w-lg px-2 pt-1.5" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((t) => {
          const cur = active === t;
          return (
            <li key={t.href}>
              {t.primary ? (
                <Link href={t.href} aria-label={t.label} className="press mx-auto -mt-5 grid size-14 place-items-center rounded-full bg-ink text-white shadow-pop ring-4 ring-white">
                  <Icon name={t.icon} className="size-6" />
                </Link>
              ) : (
                <Link href={t.href} aria-current={cur ? "page" : undefined} className={`press flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold ${cur ? "text-ink" : "text-muted"}`}>
                  <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${cur ? "bg-accent" : ""}`}><Icon name={t.icon} className="size-[19px]" /></span>
                  <span className="max-w-full truncate">{t.label}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
