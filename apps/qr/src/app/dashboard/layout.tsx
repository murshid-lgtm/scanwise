import Link from "next/link";
import { usage, planOf } from "@core/lib/codes";
import { requireWorkspace, claimInvites, myTeams, workspaceLabel } from "@/lib/workspace";
import { isAdmin } from "@/lib/admin";
import { TabBar } from "@core/components/mobile/TabBar";
import { InstallPrompt } from "@core/components/mobile/InstallPrompt";
import { ScanwiseMark } from "@core/components/Logos";
import { signOut } from "@core/auth";
import { BRAND } from "@core/lib/brand";
import { Wordmark } from "@/components/site/SiteChrome";
import { DashNav, MobileNav } from "@/components/dash/Nav";
import { TzCookie } from "@/components/dash/TzCookie";
import { Icon } from "@core/components/icons";
import { QrField } from "@/components/site/QrField";
import { AppSwitcher } from "@core/components/AppSwitcher";
import { UiLangProvider } from "@core/lib/ui-i18n";
import { uiLangOf } from "@core/lib/ui-lang";
import { uiT } from "@core/lib/ui-words";

export const metadata = { title: "Dashboard" };

function Avatar({ name, image }: { name: string; image?: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (image) return <img src={image} alt="" className="size-9 rounded-full object-cover" referrerPolicy="no-referrer" />;
  return <span className="grid size-9 place-items-center rounded-full bg-accent text-sm font-semibold">{name.slice(0, 1).toUpperCase()}</span>;
}

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const ws = await requireWorkspace();
  await claimInvites(ws.me);
  const teams = await myTeams(ws.me);
  const u = ws.owner, me = ws.me;
  const used = await usage(u.id);
  const plan = planOf(u);
  const pct = Math.min(100, Math.round((used.dynamic / plan.dynamic) * 100));
  const name = me.name || me.email?.split("@")[0] || "You";
  const admin = !!(await isAdmin());
  const lang = await uiLangOf(me);
  const t = (s: string) => uiT(lang, s);
  const switcher = teams.length > 0 && (
    <form action="/api/workspace" method="post" className="rounded-lg bg-surface p-2">
      <label htmlFor="ws" className="block px-1 pb-1 text-xs font-semibold text-muted">{t("Workspace")}</label>
      <div className="flex gap-1.5">
        <select id="ws" name="ownerId" defaultValue={u.id} className="input h-9 min-w-0 flex-1 px-2 text-sm">
          <option value={me.id}>{workspaceLabel(me)} (mine)</option>
          {teams.map((t) => <option key={t.ownerId} value={t.ownerId}>{t.name || `${t.ownerName || t.ownerEmail}'s codes`} · {t.role}</option>)}
        </select>
        <button className="btn-dark btn-sm h-9 px-3">{t("Go")}</button>
      </div>
    </form>
  );

  const planCard = (
    <div className="ink-sheen relative overflow-hidden rounded-lg p-4 text-white">
      <QrField corner="tr" cols={12} rows={8} seed={3} className="w-2/3 text-white/[.08]" />
      <p className="relative text-sm text-white/60">{ws.role === "owner" ? `${plan.name} plan` : `${workspaceLabel(u)} · ${plan.name}`}</p>
      <p className="relative mt-1 font-semibold">{used.dynamic} {t("of")} {plan.dynamic} {t("editable codes")}</p>
      <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"><div className={`h-full rounded-full ${pct >= 100 ? "bg-danger" : "bg-accent"}`} style={{ width: `${Math.max(pct, 4)}%` }} /></div>
      {u.plan !== "agency" && ws.role === "owner" && <Link href="/dashboard/billing" className="relative mt-3 inline-flex text-sm font-semibold text-accent hover:underline">{pct >= 100 ? t("Get more codes") : t("See plans")}</Link>}
    </div>
  );
  const userBlock = (
    <div className="flex items-center gap-3">
      <Avatar name={name} image={me.image} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs text-muted">{me.email}</p>
      </div>
      <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
        <button aria-label={t("Sign out")} title={t("Sign out")} className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"><Icon name="out" className="size-[18px]" /></button>
      </form>
    </div>
  );

  return (
    <UiLangProvider lang={lang}><div className="min-h-dvh bg-surface">
      <TzCookie />
      {/* phone header */}
      <header className="safe-top sticky top-0 z-30 border-b border-border bg-white/90 backdrop-blur-xl lg:hidden"><div className="flex items-center gap-3 px-4 py-3">
        <Link href="/dashboard" aria-label={`${BRAND.name} dashboard`}><Wordmark /></Link>
        <span className="ms-auto" />
        <MobileNav footer={<div className="space-y-4">{switcher}{admin && <Link href="/dashboard/admin" className="btn-secondary btn-sm w-full">{t("Admin: customers and plans")}</Link>}<AppSwitcher current="qr" />{planCard}{userBlock}</div>} />
      </div></header>

      <div className="mx-auto flex max-w-[1440px] gap-6 p-3 lg:p-4">
        <aside className="sticky top-4 hidden h-[calc(100dvh-2rem)] w-64 shrink-0 flex-col rounded-xl bg-white p-4 ring-1 ring-border lg:flex">
          <Link href="/dashboard" aria-label={`${BRAND.name} dashboard`} className="px-2 py-1"><Wordmark /></Link>
          <div className="mt-5 space-y-3">{switcher}<AppSwitcher current="qr" /></div>
          <Link href="/dashboard/new" className="btn-primary mt-5 w-full"><Icon name="plus" className="size-4" />{t("New QR code")}</Link>
          <div className="mt-6 min-h-0 overflow-y-auto"><DashNav />{admin && <Link href="/dashboard/admin" className="mt-1 flex h-10 items-center rounded-lg px-3 text-sm font-semibold text-muted hover:bg-surface hover:text-ink">{t("Admin: customers and plans")}</Link>}</div>
          <div className="mt-auto space-y-4">
            {planCard}
            <div className="border-t border-border pt-4">{userBlock}</div>
          </div>
        </aside>
        <main className="with-tabbar min-w-0 flex-1 py-2 lg:py-4 lg:pe-2"><InstallPrompt app={BRAND.name} mark={<ScanwiseMark />} />{children}</main>
      </div>
      <TabBar tabs={[
        { href: "/dashboard", label: t("Codes"), icon: "codes", exact: true, match: ["/dashboard/codes"] },
        { href: "/dashboard/analytics", label: t("Scans"), icon: "chart" },
        { href: "/dashboard/new", label: t("New QR code"), icon: "plus", primary: true },
        { href: "/dashboard/bulk", label: t("Bulk"), icon: "grid" },
        { href: "/dashboard/team", label: t("Team"), icon: "users", match: ["/dashboard/domains"] },
      ]} />
    </div></UiLangProvider>
  );
}
