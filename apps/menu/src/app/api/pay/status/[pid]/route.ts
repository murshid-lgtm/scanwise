import { eq } from "drizzle-orm";
import { db, payments } from "@core/db";

export async function GET(_req: Request, { params }: { params: Promise<{ pid: string }> }) {
  const { pid } = await params;
  const [p] = /^[0-9a-f-]{36}$/i.test(pid) ? await db.select({ status: payments.status }).from(payments).where(eq(payments.id, pid)) : [];
  return Response.json({ status: p?.status ?? "unknown" }, { headers: { "Cache-Control": "no-store" } });
}
