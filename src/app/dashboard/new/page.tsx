import { Studio } from "@/components/qr/Studio";
import { requireUser, usage, planOf, appUrl } from "@/lib/codes";

export default async function NewCode() {
  const u = await requireUser();
  const used = await usage(u.id);
  const plan = planOf(u);
  const base = process.env.NEXT_PUBLIC_SHORT_HOST ? `https://${process.env.NEXT_PUBLIC_SHORT_HOST}/` : `${appUrl()}/r/`;
  return (
    <div>
      <h1 className="mb-5 text-2xl font-extrabold">New QR code</h1>
      <Studio shortBase={base} dynamicLeft={Math.max(0, plan.dynamic - used.dynamic)} planName={plan.name} />
    </div>
  );
}
