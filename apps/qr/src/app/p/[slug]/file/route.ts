import { eq } from "drizzle-orm";
import { db, codeFiles } from "@core/db";
import { livePage } from "@/lib/pages";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const c = await livePage((await params).slug);
  if (!c || c.type !== "pdf") return new Response("Not found", { status: 404 });
  const [f] = await db.select().from(codeFiles).where(eq(codeFiles.codeId, c.id));
  if (!f) return new Response("Not found", { status: 404 });
  const dl = new URL(req.url).searchParams.has("download");
  return new Response(Buffer.from(f.data, "base64"), { headers: {
    "Content-Type": "application/pdf", "Content-Length": String(f.size), "Cache-Control": "public, max-age=60",
    "Content-Disposition": `${dl ? "attachment" : "inline"}; filename="${f.name.replace(/"/g, "")}"`, "X-Content-Type-Options": "nosniff",
  } });
}
