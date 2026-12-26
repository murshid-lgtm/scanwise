import type { MetadataRoute } from "next";

/** Makes ScanWise installable: home-screen icon, full screen, opens straight to the app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: "ScanWise",
    short_name: "ScanWise",
    description: "Make, edit and track QR codes.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
