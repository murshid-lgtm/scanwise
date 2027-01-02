"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon, type IconName } from "@core/components/icons";
import { useUi } from "@core/lib/ui-i18n";

const LINKS: [string, string, IconName][] = [
  ["/dashboard", "My codes", "codes"],
  ["/dashboard/analytics", "Analytics", "chart"],
  ["/dashboard/bulk", "Bulk create", "grid"],
  ["/dashboard/team", "Team", "users"],
  ["/dashboard/domains", "Domains", "link"],
  ["/dashboard/billing", "Plan & billing", "card"],
  ["/dashboard/settings", "Settings", "gear"],
];

export function useActive() {
  const p = usePathname();
  return (href: string) => (href === "/dashboard" ? p === href || p.startsWith("/dashboard/codes") : p.startsWith(href));
}

export function DashNav() {
  const active = useActive();
  const t = useUi();
  return (
    <nav aria-label="Dashboard" className="space-y-1">
      {LINKS.map(([href, l, icon]) => {
        const on = active(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}
            className={`relative flex items-center gap-3 rounded-full px-4 py-2.5 text-[15px] transition-colors ${on ? "font-semibold text-white" : "text-muted hover:bg-surface hover:text-ink"}`}>
            {on && <motion.span layoutId="dash-nav" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
            <Icon name={icon} className="relative size-[18px]" />
            <span className="relative">{t(l)}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Phone navigation: a menu button that opens the same links as a sheet. */
export function MobileNav({ footer }: { footer: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const p = usePathname();
  useEffect(() => setOpen(false), [p]);
  return (
    <>
      <button type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-full bg-surface lg:hidden"><Icon name="menu" /></button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="bg" className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div key="sheet" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-x-3 top-3 z-50 rounded-xl bg-white p-4 shadow-pop lg:hidden"
              initial={{ opacity: 0, y: -16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: 0.98 }} transition={{ duration: 0.25 }}>
              <div className="mb-3 flex justify-end"><button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full bg-surface"><Icon name="close" /></button></div>
              <DashNav />
              <div className="mt-4 border-t border-border pt-4">{footer}</div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
