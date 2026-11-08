import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Console",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
};

export default function ConsoleRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-ink text-[14px]">{children}</div>;
}
