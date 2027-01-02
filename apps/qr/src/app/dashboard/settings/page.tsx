import { requireUser } from "@core/lib/codes";
import { requireWorkspace, can } from "@/lib/workspace";
import { trackingOf } from "@/lib/tracking";
import { TrackingForm } from "@/components/dash/TrackingForm";
import { BrandKitCard } from "@/components/dash/BrandKitCard";
import { LanguageSwitch } from "@core/components/LanguageSwitch";
import { DeleteAccount } from "@/components/dash/DeleteAccount";
import { PageHeader } from "@core/components/PageHeader";

export default async function Settings() {
  const u = await requireUser();
  const ws = await requireWorkspace();
  const t = trackingOf(ws.owner.tracking);
  const name = u.name || u.email?.split("@")[0] || "You";
  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title="Settings" subtitle="Your account details." />
      <section className="rounded-xl bg-white p-6 ring-1 ring-border">
        <div className="flex items-center gap-4">
          {u.image
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={u.image} alt="" referrerPolicy="no-referrer" className="size-16 rounded-full object-cover" />
            : <span className="grid size-16 place-items-center rounded-full bg-accent text-2xl font-semibold">{name.slice(0, 1).toUpperCase()}</span>}
          <div className="min-w-0">
            <p className="display-sm truncate text-2xl">{name}</p>
            <p className="truncate text-muted">{u.email}</p>
          </div>
        </div>
        <dl className="mt-6 grid gap-4 border-t border-border pt-6 text-sm sm:grid-cols-3">
          <div><dt className="text-muted">Signed in with</dt><dd className="mt-1 font-semibold">{u.image ? "Google" : "Email"}</dd></div>
          <div><dt className="text-muted">Member since</dt><dd className="mt-1 font-semibold">{u.createdAt.toLocaleDateString("en", { dateStyle: "medium" })}</dd></div>
          <div><dt className="text-muted">Plan</dt><dd className="mt-1 font-semibold capitalize">{u.plan === "pro" ? "Starter" : u.plan === "business" ? "Growth" : u.plan === "agency" ? "Scale" : "Free"}</dd></div>
        </dl>
        {u.image && <p className="mt-6 text-sm text-muted">Your name and photo come from your Google account. Change them there and they update here the next time you sign in.</p>}
      </section>
      <section className="rounded-xl bg-white p-6 ring-1 ring-border">
        <h2 className="display-sm text-2xl">Language</h2>
        <p className="mb-4 mt-1 text-muted">The language of your dashboard. It also applies in Tablewise.</p>
        <LanguageSwitch current={(u.locale as "en" | "ar") ?? "en"} />
      </section>
      <section className="rounded-xl bg-white p-6 ring-1 ring-border">
        <h2 className="display-sm text-2xl">Brand kit</h2>
        <p className="mb-4 mt-1 text-muted">New codes start in this style. Save one from any code with “Use this style for all new codes”.</p>
        <BrandKitCard kit={(ws.owner.brandKit as never) ?? null} canEdit={can.edit(ws.role)} />
      </section>
      <section className="rounded-xl bg-white p-6 ring-1 ring-border">
        <h2 className="display-sm text-2xl">Tracking</h2>
        <p className="mb-5 mt-1 text-muted">Send scans to your own Google Analytics and Meta, and tag links so you can see which codes bring visits.</p>
        <TrackingForm canManage={can.manage(ws.role)} init={{ utm: t.utm, utmSource: t.utmSource, ga4Id: t.ga4Id, hasGa4Secret: !!t.ga4Secret, metaPixelId: t.metaPixelId, hasMetaToken: !!t.metaToken }} />
      </section>
      <section className="rounded-xl bg-white p-6 ring-1 ring-[#f2c9c9]">
        <h2 className="display-sm text-2xl text-danger">Delete account</h2>
        <p className="mb-5 mt-2 max-w-[60ch] text-muted">Removes your codes, logos and scan history for good, and cancels any paid plan. Editable codes stop working; static codes you&apos;ve printed keep working.</p>
        <DeleteAccount email={u.email ?? ""} />
      </section>
    </div>
  );
}
