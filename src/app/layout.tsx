import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { standaloneDemo } from "@/demos/registry";
import { SITE_URL } from "./Site";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: standaloneDemo?.title ?? "MSME Automation Hub",
  description: standaloneDemo?.pain ?? "Working apps for Indian factories, small suppliers, CA firms, clinics, gyms, garages, transporters, home services, coaching centres and property brokers. Try any of them without signing up.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={jakarta.variable}>
      <body className="font-sans text-base antialiased">{children}</body>
    </html>
  );
}
