import Link from "next/link";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, diningTables, codes } from "@/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { shortUrl, planOf } from "@/lib/codes";
import { Flash, type Flashy } from "@/components/rest/Flash";
import { Submit, ConfirmSubmit } from "@/components/rest/ui";
import { CodeThumb } from "@/components/dash/CodeThumb";
import { DownloadButtons } from "@/components/qr/DownloadButtons";
import { Icon } from "@/components/dash/icons";
import type { Design } from "@/lib/qr/render";
import { addTablesAction, updateTableAction, removeTableAction } from "../../actions";

export default async function TablesPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Flashy }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { user: u, restaurant: r } = await requireOwnedRestaurant(rid);
  const list = await db.select().from(diningTables).where(and(eq(diningTables.restaurantId, rid), eq(diningTables.active, true))).orderBy(asc(diningTables.sortOrder), asc(diningTables.label));
  const cs = list.length ? await db.select().from(codes).where(inArray(codes.id, list.map((t) => t.codeId).filter(Boolean) as string[])) : [];
  const plan = planOf(u);
  const next = list.length + 1;

  return (
    <div>
      <Flash {...sp} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-xl text-sm text-muted">Each table has its own editable QR code, so the restaurant knows which table ordered. Scans count in your QR analytics. {list.length} of {plan.tables} tables on your {plan.name} plan.</p>
        {list.length > 0 && <a href={`/print/tables/${rid}`} target="_blank" className="btn-dark"><Icon name="print" className="size-4" />Print table cards</a>}
      </div>

      <form action={addTablesAction.bind(null, rid)} className="mb-5 flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 ring-1 ring-border">
        <div><label className="label" htmlFor="t-count">Add</label><input id="t-count" name="count" type="number" min={1} max={50} defaultValue={1} className="input w-20" /></div>
        <div><label className="label" htmlFor="t-prefix">named</label><input id="t-prefix" name="prefix" defaultValue="Table" className="input w-32" /></div>
        <div><label className="label" htmlFor="t-start">starting at</label><input id="t-start" name="start" type="number" min={1} defaultValue={next} className="input w-24" /></div>
        <div><label className="label" htmlFor="t-area">Area</label><input id="t-area" name="area" defaultValue="Main" className="input w-36" placeholder="Main, Terrace…" /></div>
        <div><label className="label" htmlFor="t-seats">Seats</label><input id="t-seats" name="seats" type="number" min={1} max={30} defaultValue={4} className="input w-20" /></div>
        <Submit pending="Adding…">Add tables</Submit>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((t) => {
          const c = cs.find((x) => x.id === t.codeId);
          const link = c?.slug ? shortUrl(c.slug) : null;
          return (
            <div key={t.id} className="rounded-xl bg-white p-4 ring-1 ring-border">
              <div className="flex gap-4">
                <div className="w-24 shrink-0 rounded-lg p-1.5 ring-1 ring-border">{link && c ? <CodeThumb text={link} design={c.design as Design} dim={c.status === "paused"} /> : <div className="aspect-square bg-surface" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.label}</p>
                  <p className="text-sm text-muted">{t.area} · {t.seats} seats</p>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                    <a href={`/m/${r.slug}/t/${t.token}`} target="_blank" className="font-semibold hover:underline">Open menu</a>
                    {c && <Link href={`/dashboard/codes/${c.id}`} className="font-semibold hover:underline">Style QR</Link>}
                    {c && <Link href={`/dashboard/codes/${c.id}?tab=stats`} className="font-semibold hover:underline">Scans</Link>}
                  </div>
                </div>
              </div>
              {link && c && <div className="mt-3 [&_.btn-primary]:h-9 [&_.btn-secondary]:h-9 [&_select]:h-9"><DownloadButtons text={link} design={c.design as Design} name={`${r.name} ${t.label}`} /></div>}
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-muted">Edit table</summary>
                <form action={updateTableAction.bind(null, rid, t.id)} className="mt-2 flex flex-wrap items-end gap-2">
                  <input name="label" defaultValue={t.label} aria-label={`Name of ${t.label}`} className="input h-9 w-28" />
                  <input name="area" defaultValue={t.area} aria-label={`Area of ${t.label}`} className="input h-9 w-24" />
                  <input name="seats" type="number" defaultValue={t.seats} aria-label={`Seats at ${t.label}`} className="input h-9 w-16" />
                  <Submit className="btn-dark btn-sm">Save</Submit>
                </form>
                <form action={removeTableAction.bind(null, rid, t.id)} className="mt-2"><ConfirmSubmit message={`Remove ${t.label}? Its QR code will be switched off.`}>Remove table</ConfirmSubmit></form>
              </details>
            </div>
          );
        })}
      </div>
    </div>
  );
}
