"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@core/components/icons";
import { useUi } from "@core/lib/ui-i18n";

const LINKS: [string, string, IconName][] = [
  ["/restaurants", "Restaurants", "store"],
  ["/billing", "Plan & billing", "card"],
];

function Links() {
  const p = usePathname();
  const t = useUi();
  return (
    <nav aria-label="Tablewise" className="space-y-1">
      {LINKS.map(([href, l, icon]) => {
        const on = p.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-[15px] transition-colors ${on ? "bg-ink font-semibold text-white" : "text-muted hover:bg-surface hover:text-ink"}`}>
            <Icon name={icon} className="size-[18px]" />{t(l)}
          </Link>
        );
      })}
    </nav>
  );
}

export function ShellNav({ mobile, footer }: { mobile?: boolean; footer?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const p = usePathname();
  useEffect(() => setOpen(false), [p]);
  if (!mobile) return <Links />;
  return (
    <>
      <button type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-full bg-surface"><Icon name="menu" /></button>
      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-ink/30" onClick={() => setOpen(false)} />
          <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-x-3 top-3 z-50 rounded-xl bg-white p-4 shadow-pop">
            <div className="mb-3 flex justify-end"><button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full bg-surface"><Icon name="close" /></button></div>
            <Links />
            <div className="mt-4 border-t border-border pt-4">{footer}</div>
          </div>
        </>
      )}
    </>
  );
}
