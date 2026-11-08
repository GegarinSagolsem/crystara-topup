# Design brief

| | |
|---|---|
| **Product** | White-label storefront for in-game currency top-ups (diamonds, UC, crystals), paid by UPI. No customer accounts. |
| **Audience** | Indian mobile gamers, 16–30, mostly on phones, often on mid-range Android over 4G. They want it fast and they need to trust it with money. |
| **Feeling** | **Premium · Charged · Trustworthy.** "Premium" means restraint: few colours, hairline structure and big confident type. "Charged" comes from motion, glow and crystal imagery. "Trustworthy" shows up as clear prices, a clear status and a calm checkout. |
| **Placeholder brand** | **Crystara**, with a faceted-gem wordmark. Name, logo and both accent colours can be changed in Admin → Settings. |
| **Brand assets** | None supplied. Palette (v2, black & gold, replacing the earlier violet at the owner's request): ink `#0a0907`, surface `#12100c`, hairline `#2a2419`, text `#f7f2e7`, muted `#aba08b`, accent gold `#f5b301`, accent-2 pale gold `#ffe29a`. Text on gold is always dark (`#0a0907`). |
| **Type** | Display: **Unbounded** (wide, geometric, futuristic). UI/body: **Geist**. Numbers, codes and prices: **Geist Mono**. Hero headlines are around 6× the body size, giving strong contrast. |

## References (what was taken from each, translated rather than copied)

1. **Riot Games / VALORANT web**: editorial, oversized uppercase display type; full-bleed cinematic imagery; angular clipped corners as the brand motif; an asymmetric hero, not a centred one.
2. **Linear.app**: a dark base with 1px hairline borders in place of heavy cards; a disciplined 4/8px spacing scale; subtle radial glows instead of loud gradients; precise tabular numbers. This drives the checkout and admin UI.
3. **Stripe Checkout**: the payment step is calm and boring on purpose. One column, the total always visible, and no animation competing with the money moment.

## Deliberately absent
- No three-icon feature grid and no testimonial carousel.
- No stock photos. Game cards, banners and events use each game's **official store artwork** (owner's request); the hero keeps the generated crystal; the scrollbar is a hand-built SVG gold coin.
- SFX are **on by default** (owner's request) but only start after the visitor's first click or tap (browser policy). Visitors can mute them with the SFX toggle, and the choice is remembered.

## Home page order
1. **Hero**: asymmetric. Huge headline at left ("Top up. / Instantly."), a crystal cluster on the right that blows apart into shards as you scroll, and one CTA ("Choose your game").
   - **Scroll coin**: when you start scrolling, a 3D gold coin pops onto a gold rail at the right edge and becomes the scrollbar thumb. It spins as you scroll, and you can drag it to scroll. Reduced-motion users get a static coin.
2. **Announcement / banner rail**: admin-managed banners.
3. **Games**: a pinned horizontal-scroll rail of tall poster cards on desktop, a 2-column grid on mobile.
4. **How it works**: 3 steps with large mono numerals on a single hairline rule.
5. **Live events**: admin-managed promos.
6. **Trust strip**: UPI via Razorpay, email receipt, order tracking, support channel.
7. **FAQ**, then the footer with policies and support.

## Assumptions made (no user input given)
- References chosen by the designer, as listed above.
- Dark theme only (gaming context). No light mode for the storefront.
- English copy, INR only.
