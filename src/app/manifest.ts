import type { MetadataRoute } from "next";
import { standaloneDemo } from "@/demos/registry";

export default function manifest(): MetadataRoute.Manifest {
  const name = standaloneDemo?.title ?? "MSME Automation Hub";
  return {
    name,
    short_name: standaloneDemo?.title ?? "MSME Hub",
    start_url: "/",
    display: "standalone",
    background_color: "#e6eeeb",
    theme_color: "#1b5e4b",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
