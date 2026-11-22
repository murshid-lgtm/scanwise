import Link from "next/link";
import { requireUser, listCodes, shortUrl } from "@/lib/codes";
import { scanCounts } from "@/lib/analytics";
import { CodeList, type Row } from "@/components/dash/CodeList";
import { staticPayload, summary, type QrData } from "@/lib/qr/types";
import type { Design } from "@/lib/qr/render";

export default async function Dashboard() {
  const u = await requireUser();
  const [list, counts] = await Promise.all([listCodes(u.id), scanCounts(u.id)]);
  const rows: Row[] = list.map((c) => ({
    id: c.id, name: c.name, type: c.type, dynamic: c.dynamic, status: c.status as Row["status"], readOnly: c.readOnly,
    summary: summary(c.type, c.data as QrData), payload: c.dynamic && c.slug ? shortUrl(c.slug) : staticPayload(c.type, c.data as QrData),
    design: c.design as Design, createdAt: c.createdAt.toISOString(), total: counts.get(c.id)?.total ?? 0, recent: counts.get(c.id)?.recent ?? 0,
  }));
  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold">My codes</h1>
        <Link href="/dashboard/new" className="btn-primary">New code</Link>
      </div>
      <CodeList rows={rows} />
    </div>
  );
}
