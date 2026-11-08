"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { GemMark } from "@/components/brand/logo";

type Item = { href: string; label: string; icon: keyof typeof ICONS; badge?: number };

const ICONS = {
  dashboard: "M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z",
  orders: "M7 4h10l1 4H6l1-4Zm-1 6h12v10H6V10Zm3 3v4m6-4v4m-3-4v4",
  games: "M6 8h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.5 1.7L15 14H9l-1.5 1.7A3 3 0 0 1 2 14v-2a4 4 0 0 1 4-4Zm2 2v4m-2-2h4m6-1h.01M18 13h.01",
  banners: "M3 5h18v14H3V5Zm0 10 5-5 4 4 3-3 6 6",
  events: "M7 3v3m10-3v3M4 8h16M5 5h14v15H5V5Zm4 7h2v2H9v-2Z",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.5 7.5 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.5 7.5 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
  staff: "M16 11a4 4 0 1 0-8 0m8 0a4 4 0 1 1-8 0m8 0v0M4 21a8 8 0 0 1 16 0",
  audit: "M9 5h10M9 12h10M9 19h10M5 5h.01M5 12h.01M5 19h.01",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
} as const;

export function Sidebar({
  base,
  items,
  admin,
  isDemo,
  logout,
}: {
  base: string;
  items: Item[];
  admin: { name: string; email: string; role: string };
  isDemo: boolean;
  logout: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-1 flex-col gap-0.5" aria-label="Admin">
      {items.map((it) => {
        const href = `${base}${it.href}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={it.href}
            href={href}
            onClick={() => setOpen(false)}
            className={clsx(
              "flex h-9 items-center gap-3 rounded-lg px-2.5 text-[13px] transition-colors",
              active ? "bg-surface-3 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
            )}
          >
            <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={ICONS[it.icon]} />
            </svg>
            <span className="flex-1">{it.label}</span>
            {it.badge ? <span className="rounded-full bg-warn px-1.5 font-mono text-[10px] font-semibold text-ink">{it.badge}</span> : null}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-line pt-3">
      <div className="px-2.5">
        <p className="truncate text-[13px] font-medium">{admin.name}</p>
        <p className="truncate text-[11px] text-faint">{admin.email}</p>
        <p className="mt-1 flex gap-1.5">
          <span className="rounded border border-line px-1.5 text-[10px] uppercase tracking-wider text-muted">{admin.role}</span>
          {isDemo ? <span className="rounded border border-warn/40 px-1.5 text-[10px] uppercase tracking-wider text-warn">demo</span> : null}
        </p>
      </div>
      <form action={logout} className="mt-3">
        <button className="h-8 w-full rounded-lg text-left text-[13px] text-muted hover:bg-surface-2 hover:text-fg" style={{ paddingInline: "0.625rem" }}>
          Sign out
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-ink/90 px-4 backdrop-blur lg:hidden">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <GemMark className="size-6" /> Console
        </span>
        <button type="button" onClick={() => setOpen((o) => !o)} className="h-9 rounded-lg border border-line px-3 text-xs text-muted" aria-expanded={open}>
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open ? (
        <div className="fixed inset-0 top-14 z-40 flex flex-col gap-4 bg-ink p-4 lg:hidden">
          {nav}
          {footer}
        </div>
      ) : null}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-line bg-surface/40 p-3 lg:flex">
        <Link href={`${base}/dashboard`} className="flex items-center gap-2.5 px-2.5 pt-2">
          <GemMark className="size-6" />
          <span className="text-sm font-semibold">Console</span>
        </Link>
        {nav}
        {footer}
      </aside>
    </>
  );
}
