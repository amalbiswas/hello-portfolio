import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import { standaloneDemo } from "@/demos/registry";
import "./globals.css";

const anek = Anek_Latin({ subsets: ["latin"], variable: "--font-anek" });

export const metadata: Metadata = {
  title: standaloneDemo?.title ?? "MSME Automation Hub",
  description: standaloneDemo?.tagline ?? "Working demo apps for small manufacturers, wholesalers and local businesses.",
};

export const viewport: Viewport = { themeColor: "#1b5e4b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={anek.variable}>
      <body className="font-sans text-lg leading-normal antialiased">{children}</body>
    </html>
  );
}
