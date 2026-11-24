import Link from "next/link";
import { requireUser, usage, planOf } from "@/lib/codes";
import { signOut } from "@/auth";
import { BRAND } from "@/lib/brand";
import { Wordmark } from "@/components/site/SiteChrome";
import { DashNav } from "@/components/dash/Nav";
import { TzCookie } from "@/components/dash/TzCookie";

export const metadata = { title: "Dashboard" };

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const used = await usage(u.id);
  const plan = planOf(u);
  const pct = Math.min(100, Math.round((used.dynamic / plan.dynamic) * 100));
  return (
    <div className="min-h-dvh">
      <TzCookie />
      <header className="border-b border-ink/15">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-5">
          <Link href="/" aria-label={`${BRAND.name} home`}><Wordmark /></Link>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="spec hidden sm:inline">{u.email}</span>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}><button className="btn-ghost btn-sm">Sign out</button></form>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-6 md:grid-cols-[200px_1fr]">
        <aside className="space-y-6">
          <DashNav />
          <div className="hidden border-t border-ink/15 pt-4 text-sm md:block">
            <p className="font-semibold">{plan.name} plan</p>
            <p className="mt-1 text-muted">{used.dynamic} of {plan.dynamic} editable codes</p>
            <div className="mt-2 h-1 bg-surface"><div className={`h-full ${pct >= 100 ? "bg-danger" : "bg-accent"}`} style={{ width: `${pct}%` }} /></div>
            {u.plan !== "agency" && <Link href="/dashboard/billing" className="mt-3 inline-block font-semibold text-accent-ink">Upgrade</Link>}
          </div>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
