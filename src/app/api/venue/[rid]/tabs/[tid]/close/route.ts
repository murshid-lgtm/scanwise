import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab, json } from "@/lib/restaurant/venue-api";
import { closeTab } from "@/lib/restaurant/ordering";

/** Close a paid bill. Closing with money still owed ("write off") needs a manager. */
export const POST = venueRoute(CAN.takePayment, async (a, p, req) => {
  const b = await json<{ force?: boolean }>(req);
  const d = await venueTab(a, p.tid);
  if (b.force && !CAN.void.includes(a.role)) return Response.json({ error: "Only a manager can close a bill that isn't fully paid." }, { status: 403 });
  const t = await closeTab(d.tab.id, a.staffId, { force: !!b.force });
  return Response.json({ ok: true, status: t.status, invoiceNo: t.invoiceNo });
});
