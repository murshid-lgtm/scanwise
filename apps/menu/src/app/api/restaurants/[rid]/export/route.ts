import { and, eq } from "drizzle-orm";
import { db, restaurants } from "@core/db";
import { currentUser } from "@core/lib/codes";
import { parseRange } from "@/lib/restaurant/reports";
import { journal, xeroCsv, quickbooksCsv, billsCsv, itemsCsv } from "@/lib/restaurant/accounting";

export async function GET(req: Request, { params }: { params: Promise<{ rid: string }> }) {
  const u = await currentUser();
  const { rid } = await params;
  if (!u || !/^[0-9a-f-]{36}$/i.test(rid)) return new Response("Not found", { status: 404 });
  const [r] = await db.select().from(restaurants).where(and(eq(restaurants.id, rid), eq(restaurants.ownerId, u.id)));
  if (!r) return new Response("Not found", { status: 404 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const range = parseRange(r.timezone, sp);
  let body: string;
  switch (sp.kind) {
    case "xero": body = xeroCsv(await journal(r, range)); break;
    case "quickbooks": body = quickbooksCsv(await journal(r, range)); break;
    case "items": body = await itemsCsv(r, range); break;
    default: body = await billsCsv(r, range);
  }
  const file = `${r.name.replace(/[^\w]+/g, "-")}-${sp.kind ?? "bills"}-${range.from}-to-${range.to}.csv`;
  return new Response("﻿" + body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "no-store" } });
}
