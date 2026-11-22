import Link from "next/link";
import { requireUser, usage, planOf } from "@/lib/codes";
import { signOut } from "@/auth";
import { Logo } from "@/components/icons";
import { BRAND } from "@/lib/brand";
import { DashNav } from "@/components/dash/Nav";
import { TzCookie } from "@/components/dash/TzCookie";

export const metadata = { title: "Dashboard" };

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const used = await usage(u.id);
  const plan = planOf(u);
  const pct = Math.min(100, Math.round((used.dynamic / plan.dynamic) * 100));
  return (
    <div className="min-h-dvh bg-surface">
      <TzCookie />
      <header className="border-b border-border bg-bg">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-5">
          <Link href="/" className="flex items-center gap-2 font-extrabold"><Logo className="size-6" />{BRAND.name}</Link>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">{u.email}</span>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}><button className="btn-ghost btn-sm">Sign out</button></form>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-6 md:grid-cols-[200px_1fr]">
        <aside className="space-y-6">
          <DashNav />
          <div className="card hidden p-4 text-sm md:block">
            <p className="font-bold">{plan.name} plan</p>
            <p className="mt-1 text-muted">{used.dynamic} of {plan.dynamic} editable codes</p>
            <div className="mt-2 h-1.5 rounded-full bg-surface"><div className={`h-full rounded-full ${pct >= 100 ? "bg-danger" : "bg-accent"}`} style={{ width: `${pct}%` }} /></div>
            {u.plan !== "agency" && <Link href="/dashboard/billing" className="mt-3 inline-block font-bold text-accent">Upgrade</Link>}
          </div>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
