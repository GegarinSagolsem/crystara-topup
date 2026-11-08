import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const s = await getSettings();
  const rows = [
    ["Email", s.supportEmail, s.supportEmail ? `mailto:${s.supportEmail}` : null],
    ["WhatsApp", s.whatsapp, s.whatsapp ? `https://wa.me/${s.whatsapp.replace(/\D/g, "")}` : null],
    ["Instagram", s.instagram ? "Instagram" : null, s.instagram],
    ["Discord", s.discord ? "Join server" : null, s.discord],
    ["Telegram", s.telegram ? "Telegram" : null, s.telegram],
  ].filter((r) => r[1]) as [string, string, string | null][];

  return (
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
      <p className="eyebrow">Support</p>
      <h1 className="mt-4 font-display text-[clamp(2rem,6vw,3.25rem)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]">Contact us</h1>
      <p className="mt-4 text-muted">Include your order code (TP-XXXXXXXX) so we can help faster.</p>
      <dl className="mt-10 border-t border-line">
        {rows.map(([label, value, href]) => (
          <div key={label} className="flex items-center justify-between gap-6 border-b border-line py-5">
            <dt className="text-muted">{label}</dt>
            <dd>
              {href ? (
                <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="hover:underline">
                  {value}
                </a>
              ) : (
                value
              )}
            </dd>
          </div>
        ))}
        {rows.length === 0 ? <p className="py-5 text-muted">Contact details coming soon.</p> : null}
      </dl>
    </div>
  );
}
