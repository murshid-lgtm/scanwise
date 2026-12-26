import { eq } from "drizzle-orm";
import { db, payments } from "@core/db";
import { devProvider } from "@/lib/restaurant/pay/dev";
import { markPaid, markFailed, returnUrlFor } from "@/lib/restaurant/pay";

/** The pretend card page posts here. Only works while test payments are allowed. */
export async function POST(req: Request, { params }: { params: Promise<{ pid: string }> }) {
  if (!devProvider.configured()) return Response.json({ error: "Test payments are off." }, { status: 404 });
  const { pid } = await params;
  const fd = await req.formData();
  const [p] = /^[0-9a-f-]{36}$/i.test(pid) ? await db.select().from(payments).where(eq(payments.id, pid)) : [];
  if (!p || p.provider !== "dev") return Response.json({ error: "Not found" }, { status: 404 });
  if (fd.get("result") === "pay") await markPaid(p.id);
  else await markFailed(p.id);
  return Response.redirect(returnUrlFor(p.id), 303);
}
