import Link from "next/link";
import { redirect } from "next/navigation";
import { and, count, eq } from "drizzle-orm";
import { db, tabs } from "@/db";
import { requireVenue, CAN } from "@/lib/restaurant/access";
import { pendingCloseTotals } from "@/lib/restaurant/reports";
import { performClose } from "@/lib/restaurant/close";
import { parseMoney } from "@/lib/restaurant/money";
import { ZReport } from "@/components/rest/ZReport";
import { Submit } from "@/components/rest/ui";

export const metadata = { title: "Close the day" };

export default async function ClosePage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ error?: string }> }) {
  const { rid } = await params;
  const sp = await searchParams;
  const a = await requireVenue(rid, CAN.close);
  const p = await pendingCloseTotals(a.restaurant);
  const [{ n: openTabs }] = await db.select({ n: count() }).from(tabs).where(and(eq(tabs.restaurantId, rid), eq(tabs.status, "open")));

  async function close(fd: FormData) {
    "use server";
    const actor = await requireVenue(rid, CAN.close);
    const counted = parseMoney(String(fd.get("counted") ?? ""));
    const float = parseMoney(String(fd.get("float") ?? "0")) ?? 0;
    if (counted === null) redirect(`/venue/${rid}/close?error=${encodeURIComponent("Enter the cash you counted.")}`);
    const c = await performClose(actor.restaurant, { counted: counted!, float, note: String(fd.get("note") ?? "").slice(0, 300) || null, by: actor.name });
    redirect(actor.role === "owner" ? `/dashboard/restaurants/${rid}/closes/${c.id}` : `/venue/${rid}/close/done?c=${c.number}`);
  }

  return (
    <main className="mx-auto max-w-xl p-5 sm:p-8">
      <Link href={`/venue/${rid}`} className="text-sm text-muted">← Back</Link>
      <h1 className="display mt-2 text-4xl">Close the day</h1>
      <p className="mt-1 text-sm text-muted">Everything closed since the last Z report. Count the cash drawer, enter it, and the report is saved for the accounts.</p>
      {openTabs > 0 && <p className="mt-4 rounded-lg bg-[#fff6dd] p-3 text-sm text-warning">{openTabs} bill{openTabs > 1 ? "s are" : " is"} still open. They&apos;ll go into the next close.</p>}
      {sp.error && <p role="alert" className="mt-4 rounded-lg bg-[#fde8e8] p-3 text-sm text-danger">{sp.error}</p>}
      <div className="mt-5 rounded-xl bg-white p-5 ring-1 ring-border"><ZReport t={p.totals} cashExpected={p.cash} /></div>
      <form action={close} className="mt-5 space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="counted">Cash counted in drawer (QAR)</label><input id="counted" name="counted" inputMode="decimal" className="input" required /></div>
          <div><label className="label" htmlFor="float">Opening float left in drawer</label><input id="float" name="float" inputMode="decimal" defaultValue="0" className="input" /></div>
        </div>
        <div><label className="label" htmlFor="note">Note (optional)</label><input id="note" name="note" className="input" placeholder="e.g. 20 QAR short, explained" /></div>
        <Submit pending="Closing…">Close the day and save Z report</Submit>
      </form>
    </main>
  );
}
