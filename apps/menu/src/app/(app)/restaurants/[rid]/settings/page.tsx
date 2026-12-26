import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { availableProviders, PLANNED_PROVIDERS } from "@/lib/restaurant/pay";
import { DEFAULT_ACCOUNTS, EXPENSE_CATEGORIES } from "@/lib/restaurant/constants";
import { bpsToPct } from "@/lib/restaurant/money";
import { Flash, type Flashy } from "@core/components/ui/Flash";
import { Submit, ImageInput } from "@core/components/ui/forms";
import { updateRestaurantAction, updateAccountsAction, deleteRestaurantAction } from "../../actions";

export default async function SettingsPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Flashy }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const providers = availableProviders();
  const acc = { ...DEFAULT_ACCOUNTS, ...r.accountCodes, expenses: { ...DEFAULT_ACCOUNTS.expenses, ...(r.accountCodes.expenses ?? {}) } };

  return (
    <div className="space-y-5">
      <Flash {...sp} />
      <form action={updateRestaurantAction.bind(null, rid)} className="grid gap-5 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <h2 className="display-sm text-2xl">Profile</h2>
          <ImageInput name="logo" current={r.logo} max={400} label="Logo" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" defaultValue={r.name} className="input" required /></div>
            <div><label className="label" htmlFor="nameAr">Arabic name</label><input id="nameAr" name="nameAr" dir="rtl" defaultValue={r.nameAr ?? ""} className="input" /></div>
            <div><label className="label" htmlFor="tagline">Tagline</label><input id="tagline" name="tagline" defaultValue={r.tagline ?? ""} className="input" /></div>
            <div><label className="label" htmlFor="taglineAr">Arabic tagline</label><input id="taglineAr" name="taglineAr" dir="rtl" defaultValue={r.taglineAr ?? ""} className="input" /></div>
            <div><label className="label" htmlFor="phone">Phone</label><input id="phone" name="phone" defaultValue={r.phone ?? ""} className="input" placeholder="+974 …" /></div>
            <div><label className="label" htmlFor="brandColor">Brand colour</label><input id="brandColor" name="brandColor" type="color" defaultValue={r.brandColor} className="input p-1" /></div>
          </div>
          <div><label className="label" htmlFor="address">Address</label><input id="address" name="address" defaultValue={r.address ?? ""} className="input" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="cr">Commercial registration (CR)</label><input id="cr" name="crNumber" defaultValue={r.crNumber ?? ""} className="input" /></div>
            <div><label className="label" htmlFor="tax">Tax number</label><input id="tax" name="taxNumber" defaultValue={r.taxNumber ?? ""} className="input" /><p className="hint">Printed on receipts. For Qatar e-invoicing when it starts.</p></div>
          </div>
        </section>
        <section className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <h2 className="display-sm text-2xl">Orders and payments</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="servicePct">Service charge %</label><input id="servicePct" name="servicePct" inputMode="decimal" defaultValue={bpsToPct(r.serviceBps)} className="input" /></div>
            <div><label className="label" htmlFor="taxPct">Tax / VAT %</label><input id="taxPct" name="taxPct" inputMode="decimal" defaultValue={bpsToPct(r.taxBps)} className="input" /><p className="hint">Qatar has no VAT today; leave at 0.</p></div>
          </div>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="acceptingOrders" defaultChecked={r.acceptingOrders} className="mt-0.5 size-4" /><span><span className="font-medium">Guests can order from their phone</span><br /><span className="text-muted">Off = the QR menu is view-only (e.g. when the kitchen is closed).</span></span></label>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="guestPay" defaultChecked={r.guestPay} className="mt-0.5 size-4" /><span><span className="font-medium">Guests can pay the bill from their phone</span><br /><span className="text-muted">Full bill, split equally, or a custom amount, with an optional tip.</span></span></label>
          <div>
            <label className="label" htmlFor="payProvider">Card payments at the table</label>
            <select id="payProvider" name="payProvider" defaultValue={r.payProvider} className="input">
              <option value="none">Off — guests pay the waiter</option>
              {providers.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <p className="hint">SkipCash appears here once its keys are set on the server (SKIPCASH_CLIENT_ID, SKIPCASH_KEY_ID, SKIPCASH_KEY_SECRET, SKIPCASH_WEBHOOK_KEY). {PLANNED_PROVIDERS.map((p) => `${p.label}: ${p.note}`).join(" ")}</p>
          </div>
          <Submit>Save settings</Submit>
        </section>
      </form>

      <form action={updateAccountsAction.bind(null, rid)} className="rounded-xl bg-white p-5 ring-1 ring-border">
        <h2 className="display-sm text-2xl">Accounting codes</h2>
        <p className="mt-1 text-sm text-muted">Used in the Xero and QuickBooks exports. Match them to your chart of accounts (Xero shows codes, QuickBooks uses names — put the account name here for QuickBooks).</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {([["sales", "Food & drink sales"], ["service", "Service charge income"], ["discounts", "Discounts given"], ["tax", "Tax payable"], ["tips", "Tips owed to staff"], ["cash", "Cash on hand"], ["bank", "Bank account"], ["card", "Card clearing"], ["online", "Online payments clearing"], ["receivable", "Unpaid bills (receivable)"]] as const).map(([k, l]) => (
            <div key={k}><label className="label" htmlFor={`a-${k}`}>{l}</label><input id={`a-${k}`} name={k} defaultValue={acc[k] as string} className="input h-10" /></div>
          ))}
        </div>
        <p className="mb-2 mt-5 text-sm font-semibold">Expense accounts</p>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {EXPENSE_CATEGORIES.map((c) => <div key={c}><label className="label" htmlFor={`e-${c}`}>{c}</label><input id={`e-${c}`} name={`exp:${c}`} defaultValue={acc.expenses[c] ?? ""} className="input h-10" /></div>)}
        </div>
        <div className="mt-4"><Submit className="btn-dark">Save codes</Submit></div>
      </form>

      <form action={deleteRestaurantAction.bind(null, rid)} className="rounded-xl bg-white p-5 ring-1 ring-danger/30">
        <h2 className="font-semibold text-danger">Delete restaurant</h2>
        <p className="mt-1 text-sm text-muted">Removes the menu, tables, bills and reports for good, and switches off the table QR codes. Type <span className="font-semibold text-ink">{r.name}</span> to confirm.</p>
        <div className="mt-3 flex flex-wrap gap-2"><input name="confirm" aria-label="Restaurant name to confirm" className="input h-10 max-w-xs" /><Submit className="btn-danger btn-sm h-10" pending="Deleting…">Delete for good</Submit></div>
      </form>
    </div>
  );
}
