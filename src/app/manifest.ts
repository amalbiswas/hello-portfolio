import type { MetadataRoute } from "next";
import { standaloneDemo } from "@/demos/registry";

export default function manifest(): MetadataRoute.Manifest {
  const name = standaloneDemo?.title ?? "MSME Automation Hub";
  return {
    name,
    short_name: standaloneDemo?.title ?? "MSME Hub",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#0f172a",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
