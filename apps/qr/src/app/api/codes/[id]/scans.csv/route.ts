import { getOwnedCode } from "@core/lib/codes";
import { currentWorkspace } from "@/lib/workspace";
import { scansCsv } from "@/lib/csv";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ws = await currentWorkspace();
  if (!ws) return new Response("Sign in first.", { status: 401 });
  const c = await getOwnedCode(ws.owner.id, (await params).id);
  if (!c) return new Response("Not found", { status: 404 });
  return scansCsv(ws.owner.id, new URL(req.url).searchParams.get("range"), c.id);
}
