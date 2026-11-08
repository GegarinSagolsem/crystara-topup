import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import type { SiteSettings } from "@/db/schema";

export function Footer({ s }: { s: SiteSettings }) {
  const socials = [
    ["Instagram", s.instagram],
    ["Discord", s.discord],
    ["Telegram", s.telegram],
    ["WhatsApp", s.whatsapp ? `https://wa.me/${s.whatsapp.replace(/\D/g, "")}` : null],
  ].filter((x): x is [string, string] => Boolean(x[1]));

  return (
    <footer className="relative border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Logo name={s.brandName} logoUrl={s.logoUrl} />
          <p className="mt-4 text-sm leading-relaxed text-muted">{s.tagline}</p>
          <p className="mt-6 text-xs leading-relaxed text-faint">
            Game names and trademarks belong to their respective owners. {s.brandName} is an independent reseller and is not affiliated with any publisher.
          </p>
        </div>
        <FooterCol title="Store" links={[["All games", "/#games"], ["Events", "/#events"], ["Track an order", "/track"]]} />
        <FooterCol title="Help" links={[["Contact", "/contact"], ["Refund policy", "/legal/refunds"], ["Terms", "/legal/terms"], ["Privacy", "/legal/privacy"]]} />
        <div>
          <p className="eyebrow">Support</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {s.supportEmail ? (
              <li>
                <a className="text-muted transition-colors hover:text-fg" href={`mailto:${s.supportEmail}`}>
                  {s.supportEmail}
                </a>
              </li>
            ) : null}
            {socials.map(([label, href]) => (
              <li key={label}>
                <a className="text-muted transition-colors hover:text-fg" href={href} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} {s.brandName}. All rights reserved.</span>
          <span className="font-mono">Payments secured by Razorpay · UPI</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="eyebrow">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link className="text-muted transition-colors hover:text-fg" href={href}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
