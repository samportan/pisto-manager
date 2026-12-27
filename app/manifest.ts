import type { MetadataRoute } from "next";

/** Lets the owner put Pisto on the home screen and open it straight to the counter. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pisto",
    short_name: "Pisto",
    description: "El libro del negocio, al día.",
    start_url: "/dashboard/business/sell",
    scope: "/",
    display: "standalone",
    background_color: "#f8f6ef",
    theme_color: "#f8f6ef",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
