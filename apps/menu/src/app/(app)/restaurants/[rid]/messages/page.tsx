import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, waMessages } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { fmtDateTime } from "@/lib/restaurant/time";
import { waConfigured } from "@/lib/restaurant/whatsapp";

export const metadata = { title: "WhatsApp messages" };
const KIND: Record<string, string> = { booking: "Booking confirmed", reminder: "Booking reminder", ready: "Order ready", points: "Points and receipt", receipt: "Receipt", test: "Test" };
const STATUS: Record<string, [string, string]> = { sent: ["Sent", "bg-accent-soft text-accent-ink"], failed: ["Not delivered", "bg-[#fde8e8] text-danger"], offered: ["Staff sent by hand", "bg-surface text-muted"] };

export default async function Messages({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const rows = await db.select().from(waMessages).where(eq(waMessages.restaurantId, rid)).orderBy(desc(waMessages.createdAt)).limit(300);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{waConfigured(r) ? "Messages go automatically from your WhatsApp Business number." : "Messages open in WhatsApp for staff to send."} <Link href={`/restaurants/${rid}/settings#whatsapp`} className="font-semibold text-ink underline">WhatsApp settings</Link></p>
      <section className="overflow-x-auto rounded-xl bg-white ring-1 ring-border">
        {rows.length === 0 ? <p className="p-8 text-center text-muted">No messages yet.</p> : (
          <table className="w-full text-sm">
            <thead className="text-start text-muted"><tr className="border-b border-border"><th className="p-3 text-start font-medium">When</th><th className="p-3 text-start font-medium">To</th><th className="p-3 text-start font-medium">Message</th><th className="p-3 text-start font-medium">Status</th></tr></thead>
            <tbody className="divide-y divide-border">
              {rows.map((m) => {
                const [label, cls] = STATUS[m.status] ?? [m.status, "bg-surface"];
                return (
                  <tr key={m.id} className="align-top">
                    <td className="whitespace-nowrap p-3 text-muted">{fmtDateTime(m.createdAt, r.timezone)}</td>
                    <td className="whitespace-nowrap p-3" dir="ltr">+{m.to}</td>
                    <td className="p-3"><p className="font-medium">{KIND[m.kind.split(":")[0]] ?? m.kind}</p><p className="line-clamp-2 max-w-[52ch] text-muted">{m.body}</p>{m.error && <p className="mt-1 text-danger">{m.error}</p>}</td>
                    <td className="p-3"><span className={`chip ${cls}`}>{label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
