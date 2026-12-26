import type { Metadata, Viewport } from "next";
import { RegisterSW } from "@core/components/mobile/RegisterSW";
import "@fontsource-variable/instrument-sans/wdth.css";
import "./globals.css";
import { MENU_BRAND } from "@core/lib/brand";

export const metadata: Metadata = {
  title: { default: `${MENU_BRAND.name} — QR menu, ordering, POS and accounting for restaurants`, template: `%s · ${MENU_BRAND.name}` },
  description: MENU_BRAND.tagline,
  metadataBase: new URL(process.env.MENU_APP_URL || "http://localhost:3001"),
  icons: { icon: "/icon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: MENU_BRAND.name, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

/* edge to edge on notched phones; the keyboard shrinks the layout instead of covering inputs (Android) */
export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh">{children}<RegisterSW /></body>
    </html>
  );
}
