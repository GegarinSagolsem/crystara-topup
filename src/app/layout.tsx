import type { Metadata, Viewport } from "next";
import { Doto, Geist, Geist_Mono, Hanken_Grotesk, Unbounded } from "next/font/google";
import { headers } from "next/headers";
import { appUrl } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import "./globals.css";

const display = Unbounded({ subsets: ["latin"], variable: "--font-unbounded", weight: ["400", "500", "600", "700", "800"], display: "swap" });
const sans = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
// Holo Binder storefront type: Hanken Grotesk for everything, Doto (dot-matrix) for big numbers.
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", weight: ["400", "500", "600", "800"], display: "swap" });
const doto = Doto({ subsets: ["latin"], variable: "--font-doto", weight: ["700", "900"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(appUrl()),
    title: { default: `${s.brandName} — ${s.tagline}`, template: `%s · ${s.brandName}` },
    description: s.tagline,
    applicationName: s.brandName,
    // JPG (not WebP) so WhatsApp/Facebook/X previews render reliably.
    openGraph: { title: s.brandName, description: s.tagline, type: "website", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: s.brandName }] },
    twitter: { card: "summary_large_image", title: s.brandName, description: s.tagline, images: ["/og.jpg"] },
    icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0907",
  colorScheme: "dark",
};

const hex = (v: string, fallback: string) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback);

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers makes every page dynamic, which the per-request CSP nonce requires.
  await headers();
  const s = await getSettings();
  const theme = `:root{--brand-accent:${hex(s.accentColor, "#f5b301")};--brand-accent-2:${hex(s.accentColor2, "#ffe29a")}}`;

  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} ${hanken.variable} ${doto.variable}`} suppressHydrationWarning>
      <head>
        <style>{theme}</style>
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
