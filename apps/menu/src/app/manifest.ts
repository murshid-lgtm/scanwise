import type { MetadataRoute } from "next";

/** Makes Tablewise installable: home-screen icon, full screen, opens straight to the app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/restaurants",
    name: "Tablewise",
    short_name: "Tablewise",
    description: "Your restaurant's menu, orders, POS and books.",
    start_url: "/restaurants",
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
