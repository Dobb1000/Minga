import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "minga.",
    short_name: "minga.",
    description: "Dein München von seiner schönsten Seite – kurz, lokal, positiv",
    start_url: "/",
    display: "standalone",
    background_color: "#F3F5F8",
    theme_color: "#F3F5F8",
    icons: [{ src: "/logo.png", sizes: "522x168", type: "image/png", purpose: "any" }],
  };
}
