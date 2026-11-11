import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TopupForm } from "@/components/store/topup-form";
import { getGameBanners, getGameBySlug, getLiveEvents } from "@/lib/catalog";
import { paymentsMode } from "@/lib/env";
import { getVerifiedEmail } from "@/lib/otp";
import { getSettings } from "@/lib/settings";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getGameBySlug(slug);
  if (!data) return {};
  return {
    title: `${data.game.name} ${data.game.currencyName} top-up`,
    description: data.game.description ?? data.game.tagline ?? undefined,
    openGraph: data.game.coverUrl ? { images: [data.game.coverUrl] } : undefined,
  };
}

export default async function GamePage({ params }: Props) {
  const { slug } = await params;
  const data = await getGameBySlug(slug);
  if (!data) notFound();
  const { game, packs } = data;
  const [s, verifiedEmail, events, banners] = await Promise.all([
    getSettings(),
    getVerifiedEmail(),
    getLiveEvents(game.id),
    getGameBanners(game.id),
  ]);

  const accent = game.accentColor && /^#[0-9a-f]{6}$/i.test(game.accentColor) ? game.accentColor : null;

  return (
    <div className="relative" style={accent ? ({ ["--brand-accent" as string]: accent } as React.CSSProperties) : undefined}>
      {/* Backdrop */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[80vh] overflow-hidden" aria-hidden>
        {game.coverUrl ? <Image src={game.coverUrl} alt="" fill sizes="100vw" className="scale-110 object-cover opacity-25 blur-2xl" /> : null}
        <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/80 to-ink" />
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-32 pt-28 sm:px-6 sm:pt-32">
        <nav className="eyebrow flex items-center gap-2" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-fg">Home</Link>
          <span aria-hidden>/</span>
          <Link href="/#games" className="hover:text-fg">Games</Link>
          <span aria-hidden>/</span>
          <span className="text-fg">{game.name}</span>
        </nav>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-14">
          {/* Game identity */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="flex gap-5 lg:block">
              {game.coverUrl ? (
                <div className="clip-corner relative aspect-[3/4] w-28 shrink-0 overflow-hidden bg-surface sm:w-36 lg:w-full" style={{ ["--cut" as string]: "16px" }}>
                  <Image src={game.coverUrl} alt={game.name} fill sizes="(min-width: 1024px) 340px, 144px" className="object-cover" priority />
                  <div className="absolute inset-0 ring-1 ring-inset ring-white/10" />
                </div>
              ) : null}
              <div className="lg:mt-6">
                {game.publisher ? <p className="eyebrow">{game.publisher}</p> : null}
                <h1 className="mt-2 font-display text-2xl font-semibold uppercase leading-[1] tracking-[-0.02em] sm:text-3xl">{game.name}</h1>
                {game.tagline ? <p className="mt-3 text-sm text-muted">{game.tagline}</p> : null}
                <ul className="mt-5 hidden space-y-2 text-sm text-muted sm:block">
                  {["Delivered to your game ID", "Receipt by email", "Pay with any UPI app"].map((t) => (
                    <li key={t} className="flex items-center gap-2">
                      <Check /> {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {events.length ? (
              <div className="mt-8 space-y-3">
                {events.map((e) => (
                  <div key={e.id} className="rounded-xl border border-accent/30 bg-accent/10 p-4">
                    <p className="eyebrow !text-accent-2">Live event</p>
                    <p className="mt-1 font-medium">{e.title}</p>
                    {e.summary ? <p className="mt-1 text-sm text-muted">{e.summary}</p> : null}
                  </div>
                ))}
              </div>
            ) : null}
          </aside>

          <div className="min-w-0">
            {banners.length ? (
              <div className="clip-corner relative mb-8 aspect-[21/7] overflow-hidden bg-surface" style={{ ["--cut" as string]: "14px" }}>
                <Image src={banners[0].imageUrl} alt="" fill sizes="(min-width: 1024px) 900px, 100vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent" />
                <div className="absolute inset-y-0 left-0 flex max-w-md flex-col justify-center p-6">
                  <p className="font-display text-lg font-semibold uppercase">{banners[0].title}</p>
                  {banners[0].subtitle ? <p className="mt-1 text-sm text-white/70">{banners[0].subtitle}</p> : null}
                </div>
              </div>
            ) : null}

            <TopupForm
              brandName={s.brandName}
              game={{
                slug: game.slug,
                name: game.name,
                currencyName: game.currencyName,
                fields: game.inputFields,
                instructions: game.instructions,
              }}
              packs={packs.map((p) => ({
                id: p.id,
                name: p.name,
                quantity: p.quantity,
                bonus: p.bonus,
                pricePaise: p.pricePaise,
                comparePaise: p.comparePaise,
                badge: p.badge,
              }))}
              verifiedEmail={verifiedEmail}
              paymentsMode={paymentsMode()}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 text-accent-2" aria-hidden>
      <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
