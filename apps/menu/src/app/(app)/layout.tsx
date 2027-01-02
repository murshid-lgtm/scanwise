import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, restaurants } from "@core/db";
import { requireUser } from "@core/lib/codes";
import { signOut } from "@core/auth";
import { menuPlanOf } from "@core/lib/plans";
import { MENU_BRAND } from "@core/lib/brand";
import { TablewiseWordmark } from "@core/components/Logos";
import { AppSwitcher } from "@core/components/AppSwitcher";
import { Icon } from "@core/components/icons";
import { ShellNav } from "@/components/shell/ShellNav";
import { MenuTabs } from "@/components/shell/MenuTabs";
import { InstallPrompt } from "@core/components/mobile/InstallPrompt";
import { TablewiseMark } from "@core/components/Logos";
import { UiLangProvider } from "@core/lib/ui-i18n";
import { uiLangOf } from "@core/lib/ui-lang";
import { uiT } from "@core/lib/ui-words";
import { LanguageSwitch } from "@core/components/LanguageSwitch";

export const metadata = { title: "Restaurants" };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const plan = menuPlanOf(u);
  const mine = await db.select({ id: restaurants.id }).from(restaurants).where(eq(restaurants.ownerId, u.id)).orderBy(asc(restaurants.createdAt));
  const n = mine.length;
  const name = u.name || u.email?.split("@")[0] || "You";
  const lang = await uiLangOf(u);
  const t = (s: string) => uiT(lang, s);
  const user = (
    <div className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {u.image ? <img src={u.image} alt="" className="size-9 rounded-full object-cover" referrerPolicy="no-referrer" /> : <span className="grid size-9 place-items-center rounded-full bg-accent text-sm font-semibold">{name.slice(0, 1).toUpperCase()}</span>}
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{name}</p><p className="truncate text-xs text-muted">{u.email}</p></div>
      <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
        <button aria-label={t("Sign out")} title={t("Sign out")} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink"><Icon name="out" className="size-[18px]" /></button>
      </form>
    </div>
  );
  const planCard = (
    <div className="ink-sheen relative overflow-hidden rounded-lg p-4 text-white">
      <p className="text-sm text-white/60">{MENU_BRAND.name} {plan.name}</p>
      <p className="mt-1 font-semibold">{n} {t("of")} {plan.restaurants} {t(plan.restaurants > 1 ? "restaurants" : "restaurant")} · {plan.tables} {t("tables each")}</p>
      <Link href="/billing" className="mt-3 inline-flex text-sm font-semibold text-accent hover:underline">{t("See plans")}</Link>
    </div>
  );
  return (
    <UiLangProvider lang={lang}><div className="min-h-dvh bg-surface">
      <header className="safe-top sticky top-0 z-30 border-b border-border bg-white/90 backdrop-blur-xl lg:hidden print:hidden"><div className="flex items-center gap-3 px-4 py-3">
        <Link href="/restaurants" aria-label={`${MENU_BRAND.name} home`}><TablewiseWordmark /></Link>
        <div className="ms-auto"><ShellNav mobile footer={<div className="space-y-4"><AppSwitcher current="menu" /><LanguageSwitch current={lang} />{planCard}{user}</div>} /></div>
      </div></header>
      <div className="mx-auto flex max-w-[1440px] gap-6 p-3 lg:p-4">
        <aside className="sticky top-4 hidden h-[calc(100dvh-2rem)] w-64 shrink-0 flex-col rounded-xl bg-white p-4 ring-1 ring-border lg:flex print:hidden">
          <Link href="/restaurants" aria-label={`${MENU_BRAND.name} home`} className="px-2 py-1"><TablewiseWordmark /></Link>
          <div className="mt-5"><AppSwitcher current="menu" /></div>
          <div className="mt-5"><ShellNav /></div>
          <div className="mt-auto space-y-4"><LanguageSwitch current={lang} />{planCard}<div className="border-t border-border pt-4">{user}</div></div>
        </aside>
        <main className="with-tabbar min-w-0 flex-1 py-2 lg:py-4 lg:pe-2"><InstallPrompt app={MENU_BRAND.name} mark={<TablewiseMark />} />{children}</main>
      </div>
      <MenuTabs defaultRid={n === 1 ? mine[0].id : null} />
    </div></UiLangProvider>
  );
}
