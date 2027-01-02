import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { availableProviders, PLANNED_PROVIDERS } from "@/lib/restaurant/pay";
import { DEFAULT_ACCOUNTS, EXPENSE_CATEGORIES } from "@/lib/restaurant/constants";
import { bpsToPct } from "@/lib/restaurant/money";
import { Flash, type Flashy } from "@core/components/ui/Flash";
import { Submit, ImageInput } from "@core/components/ui/forms";
import { updateRestaurantAction, updateAccountsAction, deleteRestaurantAction } from "../../actions";
import { saveGuestExtrasAction, saveWhatsappAction, testWhatsappAction, saveDeliveryAction, newWebhookSecretAction, savePrintingAction } from "../../extras-actions";
import { DELIVERY_APPS, extrasOf } from "@/lib/restaurant/extras";
import { menuUrl } from "@core/lib/apps";
import { CopyLink } from "@/components/rest/CopyLink";

export default async function SettingsPage({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Flashy }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const providers = availableProviders();
  const x = extrasOf(r);
  const hook = `${menuUrl()}/api/hooks/delivery/${r.id}`;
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

      <div className="grid gap-5 lg:grid-cols-2">
        <form id="feedback" action={saveGuestExtrasAction.bind(null, rid)} className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <h2 className="display-sm text-2xl">Feedback after the meal</h2>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="feedback" defaultChecked={x.feedback} className="mt-0.5 size-4" /><span><span className="font-medium">Ask guests to rate their visit</span><br /><span className="text-muted">On the digital receipt once the bill is paid. 1–3 stars come to you privately; 4–5 stars are invited to review you on Google.</span></span></label>
          <div><label className="label" htmlFor="googleReviewUrl">Google review link</label><input id="googleReviewUrl" name="googleReviewUrl" defaultValue={x.googleReviewUrl} className="input" placeholder="https://g.page/r/…/review" inputMode="url" /><p className="hint">In Google Business Profile: Ask for reviews → copy the link.</p></div>
          <Submit className="btn-dark">Save feedback</Submit>
        </form>

        <form id="printing" action={savePrintingAction.bind(null, rid)} className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <h2 className="display-sm text-2xl">Printers and staff screens</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="paper">Receipt paper</label><select id="paper" name="paper" defaultValue={x.paper} className="input"><option value="80">80 mm (most printers)</option><option value="58">58 mm (small / mobile)</option></select></div>
            <div><label className="label" htmlFor="staffLocale">POS and kitchen language</label><select id="staffLocale" name="staffLocale" defaultValue={x.staffLocale} className="input"><option value="en">English</option><option value="ar">العربية (Arabic)</option></select></div>
          </div>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="printLogo" defaultChecked={x.printLogo} className="size-4" />Print the logo on receipts</label>
          <p className="text-sm text-muted">Connect a USB or Bluetooth receipt printer on the POS or kitchen screen with <b>Printer</b>. It works in Chrome and Edge on computers and Android tablets. On iPad, tickets print through the normal print dialog.</p>
          <Submit className="btn-dark">Save</Submit>
        </form>

        <section id="whatsapp" className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <h2 className="display-sm text-2xl">WhatsApp messages</h2>
          <form action={saveWhatsappAction.bind(null, rid)} className="space-y-4">
            <fieldset className="space-y-2 text-sm">
              <legend className="mb-1 font-medium">Send guests a message when</legend>
              <label className="flex items-center gap-3"><input type="checkbox" name="waBooking" defaultChecked={x.waBooking} className="size-4" />a booking is confirmed, plus a reminder 1–3 hours before</label>
              <label className="flex items-center gap-3"><input type="checkbox" name="waReady" defaultChecked={x.waReady} className="size-4" />a takeaway or online order is ready</label>
              <label className="flex items-center gap-3"><input type="checkbox" name="waPoints" defaultChecked={x.waPoints} className="size-4" />a loyalty member pays (points, receipt and rating link)</label>
            </fieldset>
            <p className="text-sm text-muted">{x.waPhoneId && x.waToken ? "Automatic: messages go from your WhatsApp Business number." : "Without the WhatsApp Business API, staff get a one-tap WhatsApp button with the message ready to send."}</p>
            <details className="rounded-lg bg-surface p-3 text-sm" open={!!x.waPhoneId}>
              <summary className="cursor-pointer font-medium">Send automatically (WhatsApp Business API)</summary>
              <div className="mt-3 grid gap-3">
                <div><label className="label" htmlFor="waPhoneId">Phone number ID</label><input id="waPhoneId" name="waPhoneId" defaultValue={x.waPhoneId} className="input" inputMode="numeric" /></div>
                <div><label className="label" htmlFor="waToken">Access token</label><input id="waToken" name="waToken" type="password" autoComplete="off" className="input" placeholder={x.waToken ? "Saved. Type a new one to replace it, or - to remove" : "Permanent token from a system user"} /></div>
                <p className="hint">From Meta Business → WhatsApp Manager → API setup. WhatsApp delivers these messages inside 24 hours of the guest writing to you; for other times, Meta asks for approved templates.</p>
              </div>
            </details>
            <Submit className="btn-dark">Save WhatsApp</Submit>
          </form>
          <form action={testWhatsappAction.bind(null, rid)} className="flex flex-wrap gap-2 border-t border-border pt-4">
            <input name="to" className="input h-10 max-w-52" inputMode="tel" placeholder="Your mobile, e.g. 974…" aria-label="Mobile for a test message" />
            <Submit className="btn-secondary btn-sm h-10">Send a test</Submit>
            <a href={`/restaurants/${rid}/messages`} className="btn-ghost btn-sm h-10">Messages sent</a>
          </form>
        </section>

        <section id="delivery" className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
          <h2 className="display-sm text-2xl">Delivery apps</h2>
          <form action={saveDeliveryAction.bind(null, rid)} className="space-y-3">
            <p className="text-sm text-muted">Orders from these apps go on the kitchen screen and into reports by app, with the commission taken off so you see what you really earn.</p>
            <div className="divide-y divide-border rounded-lg ring-1 ring-border">
              {DELIVERY_APPS.map((a) => (
                <div key={a.id} className="flex items-center gap-3 p-3 text-sm">
                  <label className="flex flex-1 items-center gap-3 font-medium"><input type="checkbox" name={`on-${a.id}`} defaultChecked={!!x.deliveryApps[a.id]?.on} className="size-4" />{a.name}</label>
                  <label className="flex items-center gap-2 text-muted">Commission<input name={`pct-${a.id}`} inputMode="decimal" defaultValue={x.deliveryApps[a.id]?.commissionPct ?? (a.id === "other" ? 0 : 25)} className="input h-9 w-16 text-center" aria-label={`${a.name} commission %`} />%</label>
                </div>
              ))}
            </div>
            <Submit className="btn-dark">Save apps</Submit>
          </form>
          <div className="space-y-2 border-t border-border pt-4 text-sm">
            <p className="font-medium">Automatic import</p>
            <p className="text-muted">Staff can key app orders in on the POS with <b>+ Delivery app</b>. To have them arrive by themselves, give this address and secret to your integration partner (Deliverect, Otter, UrbanPiper) or a Zapier step.</p>
            <CopyLink url={hook} />
            {x.webhookSecret ? <CopyLink url={x.webhookSecret} /> : <p className="text-muted">No secret yet.</p>}
            <form action={newWebhookSecretAction.bind(null, rid)}><Submit className="btn-secondary btn-sm">{x.webhookSecret ? "Make a new secret" : "Make a secret"}</Submit></form>
          </div>
        </section>
      </div>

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
