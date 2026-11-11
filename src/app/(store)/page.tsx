import Image from "next/image";
import Link from "next/link";
import { Reveal, RevealItem, SplitHeadline } from "@/components/motion/reveal";
import { BannerRail } from "@/components/store/banner-rail";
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
      <Hero gameCount={games.length} />

      <GamesRail games={games} />

      {games.length ? <Marquee items={games.map((g) => g.name.split(":")[0])} /> : null}

      {banners.length ? (
        <div className="pt-20 sm:pt-28">
          <BannerRail banners={banners} />
        </div>
      ) : null}

      <HowItWorks />

      {events.length ? <Events events={events} /> : null}

      <Trust />

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow">04 — Questions</p>
            <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.25rem)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]">
              <SplitHeadline text="Good to know" />
            </h2>
            <p className="mt-6 max-w-sm text-muted">
              Still stuck?{" "}
              {s.supportEmail ? (
                <a className="text-fg underline underline-offset-4" href={`mailto:${s.supportEmail}`}>
                  Write to us
                </a>
              ) : (
                <Link className="text-fg underline underline-offset-4" href="/contact">
                  Contact support
                </Link>
              )}{" "}
              with your order code and we&apos;ll sort it out.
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
    ["Pick your pack", "Choose the game, enter your player ID and select the pack you want. Prices include everything."],
    ["Verify your email", "We send a 6-digit code to your Gmail. That's your receipt address — no password, no account."],
    ["Pay by UPI", "GPay, PhonePe, Paytm or any UPI app. The moment it clears, your order joins the delivery queue."],
  ];
  return (
    <section id="how" className="relative mx-auto max-w-7xl scroll-mt-24 px-4 py-24 sm:px-6 sm:py-32">
      <div className="max-w-2xl">
        <p className="eyebrow">02 — How it works</p>
        <h2 className="mt-4 font-display text-[clamp(2rem,5vw,3.75rem)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]">
          <SplitHeadline text="Three steps." />
          <br />
          <span className="text-muted">
            <SplitHeadline text="Under two minutes." delay={0.15} />
          </span>
        </h2>
      </div>

      <Reveal className="mt-16 grid border-t border-line md:grid-cols-3" as="ol">
        {steps.map(([title, body], i) => (
          <RevealItem as="li" key={title} className="group relative border-b border-line py-8 md:border-b-0 md:border-r md:px-8 md:py-10 md:first:pl-0 md:last:border-r-0">
            <span className="absolute left-0 top-0 h-px w-0 bg-accent transition-all duration-700 group-hover:w-full md:first:left-0" aria-hidden />
            <span className="font-mono text-[clamp(3rem,6vw,5rem)] font-light leading-none text-line-strong transition-colors duration-500 group-hover:text-accent">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-6 font-display text-lg font-semibold uppercase tracking-[-0.01em]">{title}</h3>
            <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-muted">{body}</p>
          </RevealItem>
        ))}
      </Reveal>
    </section>
  );
}

function Events({ events }: { events: Awaited<ReturnType<typeof getLiveEvents>> }) {
  return (
    <section id="events" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-24 sm:px-6 sm:py-28">
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className="eyebrow">03 — Live now</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,5vw,3.75rem)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]">
            <SplitHeadline text="Events" />
          </h2>
        </div>
        <span className="hidden items-center gap-2 font-mono text-xs text-muted sm:flex">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-success" />
          </span>
          {events.length} active
        </span>
      </div>

      <Reveal className="mt-12 grid gap-4 md:grid-cols-2">
        {events.map((e) => (
          <RevealItem key={e.id}>
            <article className="clip-corner group relative flex h-full flex-col overflow-hidden border border-line bg-surface sm:flex-row" style={{ ["--cut" as string]: "16px" }}>
              {e.imageUrl ? (
                <div className="relative aspect-[16/9] overflow-hidden sm:aspect-auto sm:w-[42%] sm:shrink-0">
                  <Image src={e.imageUrl} alt="" fill sizes="(min-width: 768px) 300px, 100vw" className="object-cover transition-transform duration-1000 group-hover:scale-105" />
                </div>
              ) : null}
              <div className="flex flex-1 flex-col p-6">
                {e.endsAt ? <p className="eyebrow !text-accent-2">{timeLeft(e.endsAt)}</p> : null}
                <h3 className="mt-2 font-display text-xl font-semibold uppercase tracking-[-0.01em]">{e.title}</h3>
                {e.summary ? <p className="mt-3 text-[15px] leading-relaxed text-muted">{e.summary}</p> : null}
                {e.body ? <p className="mt-3 text-sm leading-relaxed text-faint">{e.body}</p> : null}
              </div>
            </article>
          </RevealItem>
        ))}
      </Reveal>
    </section>
  );
}

function timeLeft(end: Date) {
  const ms = end.getTime() - Date.now();
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  if (days >= 1) return `Ends in ${days}d ${hours}h`;
  if (hours >= 1) return `Ends in ${hours}h`;
  return "Ending soon";
}

function Trust() {
  const items = [
    ["Secured by Razorpay", "Bank-grade UPI checkout. We never see your UPI PIN."],
    ["Instant receipt", "Payment confirmation lands in your inbox straight away."],
    ["Track anytime", "Order code + email code shows live status. No login."],
    ["Real humans", "Something off? Support replies with your order in hand."],
  ];
  return (
    <section className="border-y border-line bg-surface/50">
      <Reveal className="mx-auto grid max-w-7xl sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([t, b]) => (
          <RevealItem key={t} className="border-b border-line px-4 py-8 sm:px-6 sm:[&:nth-child(odd)]:border-r lg:border-b-0 lg:border-r lg:last:border-r-0">
            <h3 className="text-[15px] font-medium">{t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{b}</p>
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
      <div className="relative mx-auto max-w-7xl px-4 py-32 text-center sm:px-6 sm:py-44">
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
          className="clip-corner mt-12 inline-flex h-13 items-center bg-fg px-8 text-[15px] font-semibold text-ink transition-opacity hover:opacity-90"
        >
          Top up now
        </Link>
      </div>
    </section>
  );
}
