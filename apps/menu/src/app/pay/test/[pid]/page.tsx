import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, payments, restaurants } from "@core/db";
import { devProvider } from "@/lib/restaurant/pay/dev";
import { fmt } from "@/lib/restaurant/money";

export const metadata = { title: "Test payment", robots: { index: false } };

export default async function TestPay({ params }: { params: Promise<{ pid: string }> }) {
  if (!devProvider.configured()) notFound();
  const { pid } = await params;
  const [row] = /^[0-9a-f-]{36}$/i.test(pid) ? await db.select({ p: payments, r: restaurants }).from(payments).innerJoin(restaurants, eq(payments.restaurantId, restaurants.id)).where(eq(payments.id, pid)) : [];
  if (!row || row.p.provider !== "dev") notFound();
  const { p, r } = row;
  return (
    <main className="grid min-h-dvh place-items-center bg-surface p-5">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-pop">
        <p className="chip bg-[#fff1cc] text-warning">Test mode — no real money moves</p>
        <p className="mt-4 text-sm text-muted">Pay {r.name}</p>
        <p className="display mt-1 text-4xl">{fmt(p.amount + p.tip)}</p>
        {p.tip > 0 && <p className="text-sm text-muted">includes {fmt(p.tip)} tip</p>}
        <div className="mt-5 space-y-3 rounded-lg bg-surface p-4 font-mono text-sm text-muted"><p>4242 4242 4242 4242</p><p>12/30 · 123</p></div>
        <form action={`/api/pay/test/${p.id}`} method="post" className="mt-5 grid gap-2">
          <button name="result" value="pay" className="btn-primary w-full">Pay {fmt(p.amount + p.tip)}</button>
          <button name="result" value="fail" className="btn-ghost w-full">Decline card</button>
        </form>
      </div>
    </main>
  );
}
