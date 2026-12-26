import { and, asc, eq, ne } from "drizzle-orm";
import { zipSync, strToU8 } from "fflate";
import { db, codes } from "@core/db";
import { shortUrl } from "@core/lib/codes";
import { renderSvg, type Design } from "@core/lib/qr/render";
import { currentWorkspace } from "@/lib/workspace";
import { domainMap } from "@/lib/domains";

const file = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "code";
const csv = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** One ZIP: an SVG per code (print-ready, any size) plus links.csv with every short link. */
export async function GET(_req: Request, { params }: { params: Promise<{ batch: string }> }) {
  const ws = await currentWorkspace();
  if (!ws) return new Response("Sign in first.", { status: 401 });
  const batch = decodeURIComponent((await params).batch);
  const list = await db.select().from(codes).where(and(eq(codes.userId, ws.owner.id), eq(codes.batch, batch), ne(codes.status, "deleted"))).orderBy(asc(codes.createdAt));
  if (!list.length) return new Response("Not found", { status: 404 });
  const hosts = await domainMap(ws.owner.id);
  const files: Record<string, Uint8Array> = {};
  const used = new Set<string>();
  const lines = ["name,short_link,destination"];
  for (const c of list) {
    const link = shortUrl(c.slug!, hosts.get(c.domainId ?? ""));
    let base = file(c.name), n = 2;
    while (used.has(base)) base = `${file(c.name)}-${n++}`;
    used.add(base);
    files[`${base}.svg`] = strToU8(renderSvg(link, c.design as Design, { size: 1024 }).svg);
    lines.push([c.name, link, String((c.data as { url?: string }).url ?? "")].map(csv).join(","));
  }
  files["links.csv"] = strToU8(lines.join("\n"));
  const zip = zipSync(files, { level: 6 });
  return new Response(zip as unknown as BodyInit, { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${file(batch.split("·")[0])}-qr-codes.zip"`, "Cache-Control": "no-store" } });
}
