import Link from "next/link";
import { requireVenue, CAN } from "@/lib/restaurant/access";
import { Icon } from "@/components/dash/icons";
import { SignOut } from "@/components/venue/SignOut";
import { ROLE_LABEL } from "@/lib/restaurant/constants";

export default async function Launcher({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ denied?: string }> }) {
  const { rid } = await params;
  const sp = await searchParams;
  const a = await requireVenue(rid, ["owner", "manager", "cashier", "waiter", "kitchen"]);
  const tiles: [string, string, "wallet" | "fire" | "receipt" | "store", boolean, string][] = [
    ["pos", "POS", "wallet", CAN.pos.includes(a.role), "Tables, orders, bills and payments"],
    ["kitchen", "Kitchen screen", "fire", CAN.kitchen.includes(a.role), "New orders, cooking, ready to serve"],
    ["close", "Close the day", "receipt", CAN.close.includes(a.role), "Count the cash and print the Z report"],
  ];
  return (
    <main className="mx-auto max-w-3xl p-5 sm:p-10">
      <div className="flex items-center justify-between gap-3">
        <div><p className="text-sm text-muted">{a.restaurant.name}</p><h1 className="display text-4xl">Hi {a.name.split(" ")[0]}</h1><p className="text-sm text-muted">{a.role === "owner" ? "Owner" : ROLE_LABEL[a.role]}</p></div>
        {a.role !== "owner" ? <SignOut rid={rid} /> : <Link href={`/dashboard/restaurants/${rid}`} className="btn-secondary btn-sm">Dashboard</Link>}
      </div>
      {sp.denied && <p role="alert" className="mt-5 rounded-lg bg-[#fde8e8] p-4 text-sm text-danger">Your role can&apos;t open that screen. Ask a manager.</p>}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {tiles.filter((t) => t[3]).map(([href, label, icon, , sub]) => (
          <Link key={href} href={`/venue/${rid}/${href}`} className="rounded-xl bg-white p-6 ring-1 ring-border transition-shadow hover:shadow-card">
            <span className="grid size-12 place-items-center rounded-full bg-accent"><Icon name={icon} className="size-6" /></span>
            <p className="mt-4 text-lg font-semibold">{label}</p><p className="mt-1 text-sm text-muted">{sub}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
