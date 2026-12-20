import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Skincare Tracker",
    short_name: "Skincare",
    description: "Track your products, morning and night routines, and how your skin is doing.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f4f6f3",
    theme_color: "#3f6656",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
    ],
  };
}
