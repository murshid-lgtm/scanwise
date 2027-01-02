import Link from "next/link";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, feedback } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { extrasOf } from "@/lib/restaurant/extras";
import { fmtDateTime } from "@/lib/restaurant/time";

export const metadata = { title: "Feedback" };

export default async function FeedbackPage({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const x = extrasOf(r);
  const since = new Date(Date.now() - 30 * 86400_000);
  const [s] = await db.select({
    n: sql<number>`count(*)::int`, avg: sql<number>`coalesce(avg(${feedback.rating}), 0)::float`,
    google: sql<number>`count(*) filter (where ${feedback.toGoogle})::int`, low: sql<number>`count(*) filter (where ${feedback.rating} <= 3)::int`,
  }).from(feedback).where(and(eq(feedback.restaurantId, rid), gte(feedback.createdAt, since)));
  const rows = await db.select().from(feedback).where(eq(feedback.restaurantId, rid)).orderBy(desc(feedback.createdAt)).limit(200);
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: rows.filter((f) => f.rating === n).length }));
  const max = Math.max(1, ...dist.map((d) => d.c));
  return (
    <div className="space-y-5">
      {!x.feedback && <p className="rounded-lg bg-[#fff6dd] p-4 text-sm text-warning">Ratings are switched off. <Link href={`/restaurants/${rid}/settings#feedback`} className="font-semibold underline">Switch them on</Link>.</p>}
      {x.feedback && !x.googleReviewUrl && <p className="rounded-lg bg-surface p-4 text-sm">Add your <Link href={`/restaurants/${rid}/settings#feedback`} className="font-semibold underline">Google review link</Link> so happy guests are sent there.</p>}
      <section className="grid gap-3 sm:grid-cols-4">
        {[["Average, last 30 days", s.n ? s.avg.toFixed(1) + " ★" : "–"], ["Ratings", String(s.n)], ["Sent to Google", String(s.google)], ["Need attention", String(s.low)]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-white p-4 ring-1 ring-border"><p className="text-sm text-muted">{k}</p><p className="display mt-1 text-3xl">{v}</p></div>
        ))}
      </section>
      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <section className="rounded-xl bg-white p-5 ring-1 ring-border" aria-label="Ratings by stars">
          {dist.map((d) => (
            <div key={d.n} className="flex items-center gap-3 py-1 text-sm">
              <span className="w-8 tabular-nums">{d.n} ★</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface"><span className="block h-full rounded-full bg-[#f5b400]" style={{ width: `${(d.c / max) * 100}%` }} /></span>
              <span className="w-8 text-end tabular-nums text-muted">{d.c}</span>
            </div>
          ))}
        </section>
        <section className="rounded-xl bg-white ring-1 ring-border">
          {rows.length === 0 ? <p className="p-8 text-center text-muted">No ratings yet. Guests see the stars on their receipt after they pay.</p> : (
            <ul className="divide-y divide-border">
              {rows.map((f) => (
                <li key={f.id} className="p-4 text-sm">
                  <p className="flex flex-wrap items-center gap-2"><span className="font-semibold text-[#c98f00]">{"★".repeat(f.rating)}<span className="text-border">{"★".repeat(5 - f.rating)}</span></span>
                    <span className="text-muted">{fmtDateTime(f.createdAt, r.timezone)}{f.name ? ` · ${f.name}` : ""}</span>
                    {f.phone && <a dir="ltr" className="text-muted underline" href={`https://wa.me/${f.phone.replace(/\D/g, "")}`}>{f.phone}</a>}
                    {f.toGoogle && <span className="chip bg-accent-soft text-accent-ink">Sent to Google</span>}
                  </p>
                  {f.comment && <p className="mt-1.5">{f.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
