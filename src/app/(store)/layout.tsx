import type { Viewport } from "next";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { SfxProvider } from "@/components/sfx/sfx";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { getSettings } from "@/lib/settings";

export const viewport: Viewport = {
  themeColor: "#ecedf2",
  colorScheme: "light",
};

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();

  if (s.maintenance) {
    return (
      <main className="theme-holo grid min-h-dvh place-items-center px-6 text-center">
        <div className="max-w-md">
          <p className="eyebrow">Scheduled maintenance</p>
          <h1 className="mt-4 font-display text-3xl font-semibold">{s.brandName} will be right back.</h1>
          <p className="mt-4 text-muted">We&apos;re upgrading the store. Orders already paid are safe and will be delivered.</p>
        </div>
      </main>
    );
  }

  return (
    <div className="theme-holo">
      <SfxProvider>
        <SmoothScroll />
        <Header brandName={s.brandName} logoUrl={s.logoUrl} announcement={s.announcement} />
        <main id="main">{children}</main>
        <Footer s={s} />
      </SfxProvider>
    </div>
  );
}
