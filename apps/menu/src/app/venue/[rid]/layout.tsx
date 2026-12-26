export const metadata = { title: "Restaurant", robots: { index: false } };
export const viewport = { themeColor: "#18181b" };
export default function VenueLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-surface">{children}</div>;
}
