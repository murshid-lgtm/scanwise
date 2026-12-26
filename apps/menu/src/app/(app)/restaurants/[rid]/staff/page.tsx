import { asc, eq } from "drizzle-orm";
import { db, staff } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { menuUrl } from "@core/lib/apps";
import { ROLE_LABEL } from "@/lib/restaurant/constants";
import { Flash, type Flashy } from "@core/components/ui/Flash";
import { Submit } from "@core/components/ui/forms";
import { addStaffAction, updateStaffAction } from "../../actions";

const ROLES = Object.entries(ROLE_LABEL) as [keyof typeof ROLE_LABEL, string][];
const WHAT: Record<string, string> = {
  manager: "Everything on the floor: orders, discounts, voids, payments, day close.",
  cashier: "Orders and payments. No discounts or voids.",
  waiter: "Takes orders on the POS and sees the kitchen screen. No payments.",
  kitchen: "Kitchen screen only.",
};

export default async function StaffPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Flashy }) {
  const { rid } = await params;
  const sp = await searchParams;
  await requireOwnedRestaurant(rid);
  const list = await db.select().from(staff).where(eq(staff.restaurantId, rid)).orderBy(asc(staff.name));
  return (
    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      <div>
        <Flash {...sp} />
        <div className="rounded-xl bg-white ring-1 ring-border">
          {list.length === 0 && <p className="p-6 text-sm text-muted">No staff yet. Add your team on the right: each person gets a PIN for the POS and kitchen screen.</p>}
          <ul className="divide-y divide-border">
            {list.map((s) => (
              <li key={s.id} className="p-4">
                <form action={updateStaffAction.bind(null, rid, s.id)} className="flex flex-wrap items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-full bg-surface font-semibold">{s.name.slice(0, 1)}</span>
                  <p className={`min-w-28 flex-1 font-medium ${s.active ? "" : "text-muted line-through"}`}>{s.name}</p>
                  <select name="role" defaultValue={s.role} aria-label={`${s.name}'s role`} className="input h-9 w-32">{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                  <input name="pin" inputMode="numeric" pattern="\d{4,6}" placeholder="New PIN" aria-label={`New PIN for ${s.name}`} className="input h-9 w-28" />
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={s.active} className="size-4" />Active</label>
                  <Submit className="btn-dark btn-sm">Save</Submit>
                </form>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-5 rounded-xl bg-surface p-5 text-sm">
          <p className="font-semibold">Where staff sign in</p>
          <p className="mt-1 break-all font-mono text-[13px]">{menuUrl()}/venue/{rid}</p>
          <ul className="mt-3 space-y-1 text-muted">{ROLES.map(([k, l]) => <li key={k}><span className="font-medium text-ink">{l}:</span> {WHAT[k]}</li>)}</ul>
        </div>
      </div>
      <form action={addStaffAction.bind(null, rid)} className="h-fit space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
        <h2 className="display-sm text-2xl">Add a team member</h2>
        <div><label className="label" htmlFor="s-name">Name</label><input id="s-name" name="name" className="input" required maxLength={40} /></div>
        <div><label className="label" htmlFor="s-role">Role</label><select id="s-role" name="role" className="input" defaultValue="waiter">{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div><label className="label" htmlFor="s-pin">PIN (4–6 digits)</label><input id="s-pin" name="pin" inputMode="numeric" pattern="\d{4,6}" className="input" required /><p className="hint">Tell them in person. Each PIN is stored scrambled; you can set a new one any time.</p></div>
        <Submit>Add</Submit>
      </form>
    </div>
  );
}
