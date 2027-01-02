import { currentWorkspace } from "@/lib/workspace";
import { scansCsv } from "@/lib/csv";

export async function GET(req: Request) {
  const ws = await currentWorkspace();
  if (!ws) return new Response("Sign in first.", { status: 401 });
  return scansCsv(ws.owner.id, new URL(req.url).searchParams.get("range"));
}
