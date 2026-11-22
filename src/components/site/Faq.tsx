import { BRAND } from "@/lib/brand";
import { PLANS } from "@/lib/plans";

export const FAQ: [string, string][] = [
  ["What's the difference between editable and static codes?", "A static code stores its content inside the image, so it can never change. An editable (dynamic) code stores a short link to us; we send each scan to the destination you've set, which you can change whenever you like."],
  ["How do I change where an editable code goes?", "Open it in your dashboard, edit the destination and save. The very next scan goes to the new place. Nothing about the printed image changes."],
  ["Do the codes expire?", "No. Static codes work forever with no server involved. Editable codes keep working on every plan, including after you cancel a paid plan."],
  ["Which file types can I download?", "SVG for print (it scales to any size) and PNG from 512 to 4096 pixels for screens and documents."],
  ["What do scan stats include?", "Date and time, device type, browser, operating system and country when available. Link previews and bots are counted separately. We never store IP addresses."],
  ["Will people see ads when they scan?", `Never. ${BRAND.name} sends scanners straight to your destination, or to a simple one-button page for things like phone numbers and contact cards.`],
  ["What happens if I pause or delete a code?", "Paused codes show a short 'switched off' page until you turn them back on. Deleted codes show a 'removed' page, and their short link is never given to anyone else."],
  ["Are there limits?", `The free plan includes ${PLANS.free.dynamic} editable codes and unlimited static codes (up to 1,000 saved). Scans are never capped on any plan.`],
  ["Can I delete my account?", "Yes, from Settings. It removes your codes, logos and scan history for good."],
];

export function Faq({ items = FAQ }: { items?: [string, string][] }) {
  return (
    <div className="mt-6 divide-y divide-border rounded-lg border border-border">
      {items.map(([q, a]) => (
        <details key={q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
            {q}<span className="text-xl text-muted transition group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="mt-3 text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
