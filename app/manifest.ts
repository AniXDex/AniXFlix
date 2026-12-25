import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AniXFlix",
    short_name: "AniXFlix",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [
      { src: "/icons/anixflix-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/anixflix-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/anixflix-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
