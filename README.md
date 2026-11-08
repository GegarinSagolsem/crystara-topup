# Crystara: game top-up storefront

A white-label store for selling in-game currency (diamonds, UC, crystals) with **UPI payments through Razorpay**, **no customer accounts** (email one-time codes instead), and a **hidden, 2FA-protected admin console** for managing games, packs, banners, events, orders and staff.

Built with Next.js 16, React 19, Tailwind CSS 4, Drizzle ORM and Postgres, with GSAP, Lenis and Motion for animation.

## Features

**Storefront**
- Cinematic black-and-gold home page: a 3D gold coin that flies into the scrollbar and becomes a draggable thumb, flipping coins that fall as you scroll, velocity marquee, banner carousel, pinned horizontal games rail, how-it-works, live events, FAQ
- Per-game checkout: the fields each game needs (Player ID, Zone ID, UID + server…), animated pack picker, email OTP and UPI payment
- Order tracking with order code + email OTP (no login)
- Synthesized sound effects, including coin clinks: on by default, start after the first tap, can be muted, and respect reduced motion
- Policy pages (terms, privacy, refunds) and a contact page, which Razorpay activation requires

**Admin console** at a secret URL
- Email + password + **TOTP 2-step verification** (Google Authenticator / Authy)
- Owner and Staff roles; staff can only fulfil orders
- Orders queue: copy the player ID, mark processing/delivered/refunded; the customer is emailed automatically
- Games & packs editor with a custom-field builder, banners and events with scheduling, white-label site settings (name, logo, colours, contacts, policies, maintenance mode), staff management and an audit log

**Security**: see [docs/SECURITY.md](docs/SECURITY.md).

## Quick start (local, zero external services)

```bash
npm install
cp .env.example .env.local     # then set ADMIN_PATH, SESSION_SECRET, ENCRYPTION_KEY, DEMO_MODE=true
npm run setup                  # migrate + seed demo catalogue (embedded Postgres in ./.data)
npm run admin:create -- --email you@example.com --name "Your Name"
npm run dev
```

- Store: http://localhost:3000
- Admin: `http://localhost:3000/<ADMIN_PATH>`

Without Razorpay or Resend keys, the store runs in **demo mode**: a simulated UPI sheet, and OTP codes shown on screen.

> The embedded database is single-process. Stop `npm run dev` before running `db:*` or `admin:create` scripts.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `start` | Production build / serve |
| `npm run setup` | Migrate + seed |
| `npm run db:generate` | Create a migration after editing `src/db/schema.ts` |
| `npm run admin:create -- --email … --name … [--role owner\|staff]` | Create or reset an admin (prints password + 2FA QR once) |
| `npm run test` | Unit tests (Vitest) |
| `npx playwright test` | End-to-end tests (needs `DEMO_MODE=true`, no payment/email keys) |
| `npm run lint` / `typecheck` | Static checks |

## Deploying

See **[docs/BUYER_SETUP.md](docs/BUYER_SETUP.md)** for a step-by-step guide to going live on Vercel with Neon, Razorpay, Resend and Vercel Blob.

## Project map

```
src/app/(store)/         storefront pages
src/app/sys-console/     admin console (served only at /<ADMIN_PATH>)
src/app/api/             OTP, checkout, payment verify, webhook, tracking
src/proxy.ts             CSP nonce, secret admin path, 404 cloaking
src/lib/                 auth, crypto, orders, payments, rate limiting, email
src/db/schema.ts         database schema (Drizzle)
scripts/                 migrate, seed, create-admin
e2e/                     Playwright tests
```
