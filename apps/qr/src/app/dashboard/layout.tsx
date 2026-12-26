import Link from "next/link";
import { requireUser, usage, planOf } from "@core/lib/codes";
import { signOut } from "@core/auth";
import { BRAND } from "@core/lib/brand";
import { Wordmark } from "@/components/site/SiteChrome";
import { DashNav, MobileNav } from "@/components/dash/Nav";
import { TzCookie } from "@/components/dash/TzCookie";
import { Icon } from "@core/components/icons";
import { QrField } from "@/components/site/QrField";
import { AppSwitcher } from "@core/components/AppSwitcher";

export const metadata = { title: "Dashboard" };

function Avatar({ name, image }: { name: string; image?: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (image) return <img src={image} alt="" className="size-9 rounded-full object-cover" referrerPolicy="no-referrer" />;
  return <span className="grid size-9 place-items-center rounded-full bg-accent text-sm font-semibold">{name.slice(0, 1).toUpperCase()}</span>;
}

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const used = await usage(u.id);
  const plan = planOf(u);
  const pct = Math.min(100, Math.round((used.dynamic / plan.dynamic) * 100));
  const name = u.name || u.email?.split("@")[0] || "You";

  const planCard = (
    <div className="ink-sheen relative overflow-hidden rounded-lg p-4 text-white">
      <QrField corner="tr" cols={12} rows={8} seed={3} className="w-2/3 text-white/[.08]" />
      <p className="relative text-sm text-white/60">{plan.name} plan</p>
      <p className="relative mt-1 font-semibold">{used.dynamic} of {plan.dynamic} editable codes</p>
      <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"><div className={`h-full rounded-full ${pct >= 100 ? "bg-danger" : "bg-accent"}`} style={{ width: `${Math.max(pct, 4)}%` }} /></div>
      {u.plan !== "agency" && <Link href="/dashboard/billing" className="relative mt-3 inline-flex text-sm font-semibold text-accent hover:underline">{pct >= 100 ? "Get more codes" : "See plans"}</Link>}
    </div>
  );
  const userBlock = (
    <div className="flex items-center gap-3">
      <Avatar name={name} image={u.image} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs text-muted">{u.email}</p>
      </div>
      <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
        <button aria-label="Sign out" title="Sign out" className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"><Icon name="out" className="size-[18px]" /></button>
      </form>
    </div>
  );

  return (
    <div className="min-h-dvh bg-surface">
      <TzCookie />
      {/* phone header */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-white/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Link href="/dashboard" aria-label={`${BRAND.name} dashboard`}><Wordmark /></Link>
        <Link href="/dashboard/new" className="btn-primary btn-sm ml-auto"><Icon name="plus" className="size-4" />New</Link>
        <MobileNav footer={<div className="space-y-4"><AppSwitcher current="qr" />{planCard}{userBlock}</div>} />
      </header>

      <div className="mx-auto flex max-w-[1440px] gap-6 p-3 lg:p-4">
        <aside className="sticky top-4 hidden h-[calc(100dvh-2rem)] w-64 shrink-0 flex-col rounded-xl bg-white p-4 ring-1 ring-border lg:flex">
          <Link href="/dashboard" aria-label={`${BRAND.name} dashboard`} className="px-2 py-1"><Wordmark /></Link>
          <div className="mt-5"><AppSwitcher current="qr" /></div>
          <Link href="/dashboard/new" className="btn-primary mt-5 w-full"><Icon name="plus" className="size-4" />New QR code</Link>
          <div className="mt-6"><DashNav /></div>
          <div className="mt-auto space-y-4">
            {planCard}
            <div className="border-t border-border pt-4">{userBlock}</div>
          </div>
        </aside>
        <main className="min-w-0 flex-1 py-2 lg:py-4 lg:pr-2">{children}</main>
      </div>
    </div>
  );
}
