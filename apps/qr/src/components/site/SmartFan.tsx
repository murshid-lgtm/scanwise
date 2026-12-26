import { renderSvg } from "@core/lib/qr/render";

/** One printed code, many destinations: the rules a smart link checks, top to bottom. */
const ROUTES: { when: string; to: string; note: string; tone: "ink" | "lime" | "plain" }[] = [
  { when: "On an iPhone", to: "apps.apple.com/your-app", note: "Device", tone: "plain" },
  { when: "On Android", to: "play.google.com/your-app", note: "Device", tone: "plain" },
  { when: "Scanned in Saudi Arabia", to: "yourbrand.com/sa", note: "Country", tone: "plain" },
  { when: "Weekdays 07:00–11:00", to: "yourbrand.com/breakfast", note: "Time of day", tone: "plain" },
  { when: "Everyone else, 50%", to: "yourbrand.com/offer-a", note: "A/B test", tone: "lime" },
  { when: "Everyone else, 50%", to: "yourbrand.com/offer-b", note: "A/B test", tone: "lime" },
];

export function SmartFan() {
  const code = renderSvg("https://go.yourbrand.com/spring", { pattern: "liquid", corner: "round", fg: "#18181b" }, { size: 220 }).svg;
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[auto_1fr] lg:gap-0">
      <div className="relative z-10 mx-auto w-56 rounded-xl bg-white p-4 shadow-paper ring-1 ring-border lg:mx-0">
        <div className="[&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: code }} />
        <p className="mt-2 text-center font-mono text-[13px] font-semibold">go.yourbrand.com/spring</p>
      </div>
      <ol className="relative space-y-2.5 lg:ps-16" aria-label="Where each scan goes, checked top to bottom">
        <span aria-hidden className="absolute bottom-6 start-6 top-6 hidden w-0.5 bg-ink/15 lg:block" />
        {ROUTES.map((r, i) => (
          <li key={i} className="relative flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-white px-4 py-3 ring-1 ring-border">
            <span aria-hidden className="absolute -start-10 top-1/2 hidden h-0.5 w-10 bg-ink/15 lg:block" />
            <span className="w-52 shrink-0 font-semibold">{r.when}</span>
            <span className="min-w-0 flex-1 truncate font-mono text-sm text-muted">{r.to}</span>
            <span className={`chip ${r.tone === "lime" ? "bg-accent text-ink" : "bg-surface text-muted"}`}>{r.note}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
