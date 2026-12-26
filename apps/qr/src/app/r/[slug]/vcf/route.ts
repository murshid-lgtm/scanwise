import { and, eq } from "drizzle-orm";
import { db, codes } from "@core/db";
import { vcardText, type QrData } from "@core/lib/qr/types";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [c] = /^[0-9A-Za-z]{6,16}$/.test(slug) ? await db.select().from(codes).where(and(eq(codes.slug, slug), eq(codes.status, "active"), eq(codes.type, "vcard"))) : [];
  if (!c) return new Response("Not found", { status: 404 });
  const d = c.data as QrData;
  const file = (String([d.firstName, d.lastName].filter(Boolean).join("-") || d.org || "contact")).replace(/[^\w-]+/g, "_");
  return new Response(vcardText(d), { headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": `attachment; filename="${file}.vcf"`, "Cache-Control": "no-store" } });
}
