import { Studio } from "@/components/qr/Studio";
import { PageHeader } from "@core/components/PageHeader";
import { usage, planOf, appUrl } from "@core/lib/codes";
import { redirect } from "next/navigation";
import { requireWorkspace, can } from "@/lib/workspace";
import { QR_TYPES, type QrType } from "@core/lib/qr/types";

export default async function NewCode({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const ws = await requireWorkspace();
  if (!can.edit(ws.role)) redirect("/dashboard");
  const u = ws.owner;
  const used = await usage(u.id);
  const plan = planOf(u);
  const t = (await searchParams).type;
  const initialType = (QR_TYPES as readonly string[]).includes(t ?? "") ? (t as QrType) : undefined;
  const base = process.env.NEXT_PUBLIC_SHORT_HOST ? `https://${process.env.NEXT_PUBLIC_SHORT_HOST}/` : `${appUrl()}/r/`;
  return (
    <div>
      <PageHeader title="New QR code" subtitle="Choose what it opens, fill in the details, then make it look like your brand." />
      <Studio shortBase={base} dynamicLeft={Math.max(0, plan.dynamic - used.dynamic)} planName={plan.name} initialType={initialType} brandKit={(u.brandKit as never) ?? null} />
    </div>
  );
}
