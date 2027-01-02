import { notFound } from "next/navigation";
import { timingSafeEqual } from "crypto";
import { tabDetail } from "@/lib/restaurant/ordering";
import { venueActor } from "@/lib/restaurant/access";
import { fmt } from "@/lib/restaurant/money";
import { renderSvg } from "@core/lib/qr/render";
import { invoiceQr } from "@/lib/restaurant/einvoice";
import { PrintButton } from "@core/components/ui/forms";
import { eq } from "drizzle-orm";
import { db, feedback } from "@core/db";
import { extrasOf } from "@/lib/restaurant/extras";
import { RateVisit } from "@/components/guest/RateVisit";

export const metadata = { title: "Receipt", robots: { index: false } };

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export default async function Receipt({ params, searchParams }: { params: Promise<{ tid: string }>; searchParams: Promise<{ k?: string }> }) {
  const { tid } = await params;
  const { k } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(tid)) notFound();
  const d = await tabDetail(tid);
  if (!d) notFound();
  if (!(k && same(k, d.tab.guestKey)) && !(await venueActor(d.restaurant.id))) notFound();
  const r = d.restaurant;
  const closed = d.tab.status === "closed";
  const at = d.tab.closedAt ?? new Date();
  const qr = closed ? renderSvg(invoiceQr({ seller: r.name, taxNo: r.taxNumber, at, total: d.totals.total, tax: d.totals.tax }), {}, { size: 140 }).svg : null;
  const x = extrasOf(r);
  const guest = !!(k && same(k, d.tab.guestKey));
  const rated = closed && x.feedback ? (await db.select({ id: feedback.id }).from(feedback).where(eq(feedback.tabId, d.tab.id))).length > 0 : true;
  const paper = x.paper === "58" ? "58mm" : "80mm";
  const when = at.toLocaleString("en-GB", { timeZone: r.timezone, dateStyle: "medium", timeStyle: "short" });
  const Row = ({ en, ar, v, strong }: { en: string; ar: string; v: string; strong?: boolean }) => (
    <div className={`flex justify-between gap-2 ${strong ? "text-base font-bold" : ""}`}><span>{en} <span dir="rtl" className="text-muted">{ar}</span></span><span className="tabular-nums">{v}</span></div>
  );
  return (
    <main style={{ maxWidth: paper }} className="mx-auto bg-white p-4 font-mono text-[12px] leading-snug text-ink print:p-0">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.logo && <img src={r.logo} alt="" className="mx-auto mb-2 size-14 rounded object-cover" />}
        <p className="text-base font-bold">{r.name}</p>{r.nameAr && <p dir="rtl">{r.nameAr}</p>}
        {r.address && <p>{r.address}</p>}{r.phone && <p>{r.phone}</p>}
        {r.crNumber && <p>CR {r.crNumber}</p>}{r.taxNumber && <p>Tax no. {r.taxNumber}</p>}
        <p className="mt-2 font-bold">{closed ? `TAX INVOICE ${d.tab.invoiceNo ?? ""} · فاتورة` : "BILL (not paid) · الفاتورة"}</p>
        <p>{when}{d.table ? ` · ${d.table.label}` : d.tab.customerName ? ` · ${d.tab.customerName}` : ""}</p>
      </div>
      <hr className="my-2 border-dashed border-ink/40" />
      {d.items.filter((i) => !i.voided).map((i) => (
        <div key={i.id} className="mb-1">
          <div className="flex justify-between gap-2"><span>{i.qty} × {i.name}</span><span className="tabular-nums">{(i.unitPrice * i.qty / 100).toFixed(2)}</span></div>
          {i.nameAr && <p dir="rtl" className="text-muted">{i.nameAr}</p>}
          {i.mods.length > 0 && <p className="text-muted">  {i.mods.map((m) => m.name).join(", ")}</p>}
        </div>
      ))}
      <hr className="my-2 border-dashed border-ink/40" />
      <div className="space-y-0.5">
        <Row en="Subtotal" ar="المجموع" v={(d.totals.subtotal / 100).toFixed(2)} />
        {d.totals.discount > 0 && <Row en="Discount" ar="خصم" v={`-${(d.totals.discount / 100).toFixed(2)}`} />}
        {d.totals.service > 0 && <Row en={`Service ${r.serviceBps / 100}%`} ar="خدمة" v={(d.totals.service / 100).toFixed(2)} />}
        {d.totals.tax > 0 && <Row en={`Tax ${r.taxBps / 100}%`} ar="ضريبة" v={(d.totals.tax / 100).toFixed(2)} />}
        <Row en={`Total ${r.currency}`} ar="الإجمالي" v={(d.totals.total / 100).toFixed(2)} strong />
        {d.payments.filter((p) => p.status === "succeeded").map((p) => <Row key={p.id} en={`Paid ${p.method}`} ar="مدفوع" v={(p.amount / 100).toFixed(2)} />)}
        {d.tips > 0 && <Row en="Tips" ar="إكرامية" v={(d.tips / 100).toFixed(2)} />}
        {!closed && <Row en="Due" ar="المستحق" v={fmt(d.due)} strong />}
      </div>
      {qr && <div className="mx-auto mt-3 w-28 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />}
      <style>{`@page { size: ${paper} auto; margin: 3mm }`}</style>
      <p className="mt-3 text-center">Thank you · شكراً لزيارتكم</p>
      {closed && guest && x.feedback && !rated && <div className="mt-5 font-sans print:hidden"><RateVisit tid={d.tab.id} k={k!} name={r.name} /></div>}
      <div className="mt-4 text-center print:hidden"><PrintButton /></div>
    </main>
  );
}
