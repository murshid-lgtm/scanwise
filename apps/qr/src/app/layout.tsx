import type { Metadata, Viewport } from "next";
import { RegisterSW } from "@core/components/mobile/RegisterSW";
import "@fontsource-variable/instrument-sans/wdth.css";
import "./globals.css";
import { BRAND } from "@core/lib/brand";

export const metadata: Metadata = {
  title: { default: `${BRAND.name} — free QR code generator with editable links`, template: `%s · ${BRAND.name}` },
  description: "Make QR codes for links, Wi-Fi, WhatsApp, contacts and more. Add your logo and colours, change the destination after printing, and see scans.",
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "default" },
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
