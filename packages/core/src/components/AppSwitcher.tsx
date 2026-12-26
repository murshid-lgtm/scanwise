import { BRAND, MENU_BRAND } from "@core/lib/brand";
import { qrUrl, menuUrl } from "@core/lib/apps";
import { ScanwiseMark, TablewiseMark } from "./Logos";

/** Links the two apps: shown in both sidebars. `current` is the app you're in. */
export function AppSwitcher({ current }: { current: "qr" | "menu" }) {
  const apps = [
    { id: "qr", name: BRAND.name, sub: "QR codes", href: `${qrUrl()}/dashboard`, Mark: ScanwiseMark },
    { id: "menu", name: MENU_BRAND.name, sub: "Restaurant menu & POS", href: `${menuUrl()}/restaurants`, Mark: TablewiseMark },
  ] as const;
  return (
    <div role="group" aria-label="Apps" className="grid gap-1 rounded-xl bg-surface p-1">
      {apps.map(({ id, name, sub, href, Mark }) => {
        const on = id === current;
        return (
          <a key={id} href={href} aria-current={on ? "page" : undefined} title={sub}
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors ${on ? "bg-white shadow-card" : "text-muted hover:bg-white/60 hover:text-ink"}`}>
            <Mark className="size-6 shrink-0" />
            <span className="min-w-0 leading-tight"><span className={`block truncate ${on ? "font-semibold text-ink" : ""}`}>{name}</span><span className="block truncate text-xs text-muted">{sub}</span></span>
          </a>
        );
      })}
    </div>
  );
}
