"use client";
import { usePathname } from "next/navigation";
import { TabBar, type Tab } from "@core/components/mobile/TabBar";
import { useUi } from "@core/lib/ui-i18n";

/** Phone tabs: inside a restaurant they're that restaurant's daily tools; otherwise the account. */
export function MenuTabs({ defaultRid }: { defaultRid: string | null }) {
  const path = usePathname();
  const t = useUi();
  const rid = path.match(/^\/restaurants\/([0-9a-f-]{36})/)?.[1] ?? defaultRid;
  const tabs: Tab[] = rid
    ? [
        { href: `/restaurants/${rid}`, label: "Today", icon: "store", exact: true },
        { href: `/restaurants/${rid}/menu`, label: "Menu", icon: "list" },
        { href: `/venue/${rid}/pos`, label: "POS", icon: "wallet", primary: true },
        { href: `/restaurants/${rid}/online`, label: "Bookings", icon: "bell" },
        { href: `/restaurants/${rid}/insights`, label: "Insights", icon: "chart", match: [`/restaurants/${rid}/reports`] },
      ]
    : [
        { href: "/restaurants", label: "Restaurants", icon: "store", exact: true },
        { href: "/restaurants/group", label: "Group", icon: "chart" },
        { href: "/billing", label: "Plans", icon: "card" },
      ];
  return <TabBar tabs={tabs.map((x) => ({ ...x, label: t(x.label) }))} />;
}
