import Image from "next/image";
import Link from "next/link";
import { Reveal, RevealItem, SplitHeadline } from "@/components/motion/reveal";
import { BannerRail } from "@/components/store/banner-rail";
import { EventSwitcher } from "@/components/store/event-switcher";
import { Faq } from "@/components/store/faq";
import { GamesRail } from "@/components/store/games-rail";
import { Hero } from "@/components/store/hero";
import { Marquee } from "@/components/store/marquee";
import { getActiveGames, getHomeBanners, getLiveEvents } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

export default async function HomePage() {
  const [games, banners, events, s] = await Promise.all([getActiveGames(), getHomeBanners(), getLiveEvents(), getSettings()]);

  return (
    <>
      <Hero games={games} />

      <GamesRail games={games} />

      {games.length ? <Marquee items={games.map((g) => g.name.split(":")[0])} brand={s.brandName} /> : null}

      {banners.length ? (
        <div className="pt-20 sm:pt-28">
          <BannerRail banners={banners} />
        </div>
      ) : null}

      <HowItWorks />

      {events.length ? <Events events={events} games={games} /> : null}

      <Trust />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.25rem)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]">
              <SplitHeadline text="Questions" />
            </h2>
            <p className="mt-4 max-w-sm text-muted">
              {s.supportEmail ? (
                <a className="text-fg underline underline-offset-4" href={`mailto:${s.supportEmail}`}>
                  Write to us
                </a>
              ) : (
                <Link className="text-fg underline underline-offset-4" href="/contact">
                  Contact support
                </Link>
              )}
            </p>
          </div>
          <Faq />
        </div>
      </section>

      <FinalCta />
    </>
  );
}

function HowItWorks() {
  const steps = [
    ["Pick a pack", "Game, player ID, pack"],
    ["Confirm email", "Your receipt goes here"],
    ["Pay by UPI", "Any UPI app"],
  ];
  return (
    <section id="how" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-24">
      <h2 className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-[0.95]">How it works</h2>
      <Reveal className="mt-8 grid gap-3 sm:grid-cols-3" as="ol">
        {steps.map(([title, note], i) => (
          <RevealItem as="li" key={title} className="flex items-center gap-4 rounded-[22px] bg-surface p-5">
            <span className="font-dot text-[34px] leading-none text-line-strong">{String(i + 1).padStart(2, "0")}</span>
            <span>
              <span className="block text-[17px] font-extrabold tracking-[-0.02em]">{title}</span>
              <span className="block text-[13px] text-muted">{note}</span>
            </span>
          </RevealItem>
        ))}
      </Reveal>
    </section>
  );
}

function Events({ events, games }: { events: Awaited<ReturnType<typeof getLiveEvents>>; games: { id: string; slug: string; name: string }[] }) {
  const gameOf = (id: string | null) => games.find((g) => g.id === id);
  // Up to 4 events: a full-width featured card with the rest in one row below. 5+: featured 2x2 in a 4-column grid.
  const stack = events.length <= 4;
  const colsClass = events.length - 1 >= 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";
  return (
    <section id="events" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-24">
      <h2 className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-[0.95]">Live events</h2>
      <div className="sm:hidden">
        <EventSwitcher
          events={events.map((e) => {
            const g = gameOf(e.gameId);
            return {
              id: e.id,
              title: e.title,
              summary: e.summary,
              imageUrl: e.imageUrl,
              left: e.endsAt ? timeLeft(e.endsAt) : null,
              game: g ? g.name.split(":")[0] : null,
              href: g ? `/g/${g.slug}` : null,
            };
          })}
        />
      </div>
      <Reveal className={"mt-8 hidden gap-4 sm:grid sm:grid-cols-2 " + (stack ? colsClass : "lg:grid-cols-4 lg:grid-rows-2")}>
        {events.map((e, i) => {
          const g = gameOf(e.gameId);
          const big = i === 0 && events.length > 1;
          const card = (
            <article
              className={
                "group relative h-full overflow-hidden rounded-[24px] bg-[#111116] text-white shadow-[0_24px_40px_-20px_rgba(12,12,16,.5)] " +
                (big ? (stack ? "aspect-[16/10] sm:aspect-[2/1]" : "aspect-[16/10] lg:aspect-auto lg:min-h-[440px]") : stack ? "aspect-[16/10]" : "aspect-[16/10] lg:aspect-auto lg:min-h-[212px]")
              }
            >
              {e.imageUrl ? (
                <Image
                  src={e.imageUrl}
                  alt=""
                  fill
                  sizes={big ? "(min-width: 1280px) 1232px, 100vw" : "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"}
                  className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.06]"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
              <div className="absolute inset-x-4 top-4 flex flex-wrap items-center gap-2">
                {e.endsAt ? <span className="font-dot rounded-full bg-white px-3 py-1 text-[12px] tracking-[0.06em] text-black">{timeLeft(e.endsAt)}</span> : null}
                {g ? <span className="rounded-full bg-black/55 px-3 py-1 text-[11.5px] font-semibold backdrop-blur-sm">{g.name.split(":")[0]}</span> : null}
              </div>
              <div className={"absolute inset-x-0 bottom-0 " + (big ? "p-6 sm:p-7" : "p-5")}>
                <h3 className={"font-extrabold tracking-[-0.03em] " + (big ? "text-[clamp(1.5rem,3vw,2.25rem)] leading-none" : "text-lg leading-tight")}>{e.title}</h3>
                {e.summary ? <p className={"mt-1.5 text-white/80 " + (big ? "max-w-md text-[15px]" : "line-clamp-2 text-[13px]")}>{e.summary}</p> : null}
              </div>
            </article>
          );
          return (
            <RevealItem key={e.id} className={big ? (stack ? "col-span-full" : "sm:col-span-2 lg:row-span-2") : ""}>
              {g ? (
                <Link href={`/g/${g.slug}`} aria-label={`${e.title}: top up ${g.name}`} className="block h-full rounded-[24px]">
                  {card}
                </Link>
              ) : (
                card
              )}
            </RevealItem>
          );
        })}
      </Reveal>
    </section>
  );
}

function timeLeft(end: Date) {
  const ms = end.getTime() - Date.now();
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  if (days >= 1) return `${days}d ${hours}h left`;
  if (hours >= 1) return `${hours}h left`;
  return "Ending soon";
}

function Trust() {
  const items = ["Secured by Razorpay", "Instant receipt", "Track anytime", "Real support"];
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal className="flex flex-wrap gap-2.5">
        {items.map((t) => (
          <RevealItem key={t} className="inline-flex items-center gap-2 rounded-full bg-surface py-2.5 pl-3 pr-4 text-[13.5px] font-medium">
            <span className="size-2 rounded-full bg-[conic-gradient(var(--foil))]" aria-hidden />
            {t}
          </RevealItem>
        ))}
      </Reveal>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative overflow-hidden">
      <div className="hairline-grid pointer-events-none absolute inset-0" aria-hidden />
      <div
        className="pointer-events-none absolute left-1/2 top-full size-[80vmax] -translate-x-1/2 -translate-y-1/2 opacity-50"
        style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--brand-accent) 40%, transparent), color-mix(in oklab, var(--brand-accent) 10%, transparent) 50%, transparent)" }}
        aria-hidden
      />
      <div className="relative mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <h2 className="font-display text-[clamp(2.5rem,8vw,6.5rem)] font-bold uppercase leading-[0.88] tracking-[-0.045em]">
          <SplitHeadline text="Ready" />
          <br />
          <span className="text-gradient">
            <SplitHeadline text="Player One?" delay={0.1} />
          </span>
        </h2>
        <Link
          href="#games"
          data-sfx="whoosh"
          className="holo-pill mt-10"
        >
          Top up now
          <span className="holo-orb">
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
              <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </Link>
      </div>
    </section>
  );
}
