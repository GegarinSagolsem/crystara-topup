/**
 * Seed demo catalogue (games, packs, banners, events) + default settings.
 *
 *   npm run db:seed            # only seeds when the catalogue is empty
 *   npm run db:seed -- --reset # wipes catalogue + orders first (demo resets)
 *
 * With DEMO_MODE=true it also creates the shared buyer-demo admin account.
 */
import "./_env";
import { eq } from "drizzle-orm";
import { getDb } from "../src/db";
import { admins, banners, events, games, orders, packages, siteSettings, type GameField } from "../src/db/schema";
import { hashPassword } from "../src/lib/auth/password";
import { generateTotpSecret } from "../src/lib/auth/totp";
import { encrypt } from "../src/lib/crypto";

export const DEMO_ADMIN = { email: "demo@crystara.demo", password: "Demo-Store-2026!" } as const;

type SeedPack = [name: string, quantity: number, bonus: number, rupees: number, compare?: number, badge?: string];

const rs = (r: number) => Math.round(r * 100);

const CATALOGUE: {
  slug: string;
  name: string;
  publisher: string;
  tagline: string;
  currencyName: string;
  coverUrl: string;
  fields: GameField[];
  instructions: string;
  featured: boolean;
  packs: SeedPack[];
}[] = [
  {
    slug: "mobile-legends",
    name: "Mobile Legends: Bang Bang",
    publisher: "Moonton",
    tagline: "Diamonds for skins, heroes & passes",
    currencyName: "Diamonds",
    coverUrl: "/images/games/mobile-legends.webp",
    featured: true,
    fields: [
      { key: "player_id", label: "Player ID", placeholder: "e.g. 123456789", pattern: "\\d{5,12}" },
      { key: "zone_id", label: "Zone ID", placeholder: "e.g. 2041", pattern: "\\d{3,6}" },
    ],
    instructions: "Open your profile in-game. Your Player ID is the long number; the Zone ID is the number in brackets next to it.",
    packs: [
      ["Weekly Diamond Pass", 220, 0, 159, 199, "Best value"],
      ["56 Diamonds", 51, 5, 79],
      ["86 Diamonds", 78, 8, 115],
      ["172 Diamonds", 156, 16, 225, 239, "Popular"],
      ["257 Diamonds", 234, 23, 335],
      ["344 Diamonds", 312, 32, 445],
      ["514 Diamonds", 468, 46, 665, 699],
      ["706 Diamonds", 625, 81, 899],
      ["1412 Diamonds", 1250, 162, 1799, 1899],
    ],
  },
  {
    slug: "free-fire",
    name: "Free Fire",
    publisher: "Garena",
    tagline: "Diamonds, memberships & elite passes",
    currencyName: "Diamonds",
    coverUrl: "/images/games/free-fire.webp",
    featured: true,
    fields: [{ key: "player_id", label: "Player ID", placeholder: "e.g. 1234567890", pattern: "\\d{6,12}" }],
    instructions: "Tap your avatar in the top-left of the lobby. Your Player ID is under your nickname.",
    packs: [
      ["Weekly Membership", 450, 0, 159, 179, "Best value"],
      ["Monthly Membership", 2600, 0, 749, 799],
      ["110 Diamonds", 100, 10, 80],
      ["341 Diamonds", 310, 31, 240, 249, "Popular"],
      ["572 Diamonds", 520, 52, 400],
      ["1166 Diamonds", 1060, 106, 800, 829],
      ["2398 Diamonds", 2180, 218, 1600, 1649],
    ],
  },
  {
    slug: "bgmi",
    name: "BGMI",
    publisher: "Krafton",
    tagline: "UC for Royale Pass, crates & outfits",
    currencyName: "UC",
    coverUrl: "/images/games/bgmi.webp",
    featured: true,
    fields: [{ key: "character_id", label: "Character ID", placeholder: "e.g. 5123456789", pattern: "\\d{8,12}" }],
    instructions: "Open your profile from the lobby. Your Character ID is shown under your name — tap to copy.",
    packs: [
      ["60 UC", 60, 0, 75],
      ["325 UC", 300, 25, 380, 399, "Popular"],
      ["660 UC", 600, 60, 750],
      ["1800 UC", 1500, 300, 1900, 1999, "Best value"],
      ["3850 UC", 3000, 850, 3800],
      ["8100 UC", 6000, 2100, 7600, 7999],
    ],
  },
  {
    slug: "genshin-impact",
    name: "Genshin Impact",
    publisher: "HoYoverse",
    tagline: "Genesis Crystals & Welkin Moon",
    currencyName: "Genesis Crystals",
    coverUrl: "/images/games/genshin-impact.webp",
    featured: true,
    fields: [
      { key: "uid", label: "UID", placeholder: "e.g. 812345678", pattern: "\\d{9,10}" },
      { key: "server", label: "Server", options: ["Asia", "America", "Europe", "TW, HK, MO"] },
    ],
    instructions: "Your UID is in the bottom-right corner of the screen in-game. Pick the server you play on.",
    packs: [
      ["Blessing of the Welkin Moon", 300, 0, 399, 449, "Best value"],
      ["60 Genesis Crystals", 60, 0, 79],
      ["330 Genesis Crystals", 300, 30, 399],
      ["1090 Genesis Crystals", 980, 110, 1199, 1249, "Popular"],
      ["2240 Genesis Crystals", 1980, 260, 2399],
      ["3880 Genesis Crystals", 3280, 600, 3999],
      ["8080 Genesis Crystals", 6480, 1600, 7999, 8299],
    ],
  },
];

type Db = Awaited<ReturnType<typeof getDb>>;

/** Home banners + live events (dates relative to now so the demo never looks stale). */
async function seedPromos(db: Db, ids: Record<string, string>) {
  await db.insert(banners).values([
    {
      title: "Double the shine this weekend",
      subtitle: "Bonus diamonds on every Mobile Legends pack over ₹200.",
      imageUrl: "/images/banners/mobile-legends-wide.webp",
      ctaLabel: "Top up MLBB",
      ctaHref: "/g/mobile-legends",
      gameId: ids["mobile-legends"],
      placement: "home",
      sortOrder: 0,
    },
    {
      title: "Night market: Genshin Crystals",
      subtitle: "Welkin Moon at its lowest price of the season.",
      imageUrl: "/images/banners/genshin-impact-wide.webp",
      ctaLabel: "See offers",
      ctaHref: "/g/genshin-impact",
      gameId: ids["genshin-impact"],
      placement: "home",
      sortOrder: 1,
    },
  ]);

  const now = Date.now();
  const day = 86_400_000;
  // The games' own official events (official publisher art). Real dates, India time:
  // they drop off the store automatically once they end, so refresh this list each season.
  const ist = (d: string) => new Date(`${d}T23:59:00+05:30`);
  await db.insert(events).values([
    {
      title: "Version 7.2: Hour of Ruin",
      summary: "A new Snezhnaya region, Mitya and Valeriy banners, and The Great Defense event.",
      imageUrl: "/images/banners/genshin-impact-wide.webp",
      gameId: ids["genshin-impact"],
      startsAt: new Date("2026-11-04T00:00:00+05:30"),
      endsAt: ist("2026-12-15"),
      sortOrder: 0,
    },
    {
      title: "ALL IN MLBB",
      summary: "Mobile Legends turns 10. Layla's Stellar Gala and anniversary rewards in game.",
      imageUrl: "/images/events/mlbb-all-in.webp",
      gameId: ids["mobile-legends"],
      startsAt: new Date("2026-10-09T00:00:00+05:30"),
      endsAt: ist("2026-11-19"),
      sortOrder: 1,
    },
    {
      title: "Midnight Hunters",
      summary: "The supernatural theme mode on Erangel in BGMI 4.6.",
      imageUrl: "/images/events/bgmi-midnight-hunters.webp",
      gameId: ids["bgmi"],
      startsAt: new Date("2026-09-16T00:00:00+05:30"),
      endsAt: ist("2026-11-16"),
      sortOrder: 2,
    },
    {
      title: "Free Fire India Diwali",
      summary: "Free Fire India is live, with a Diwali celebration in game.",
      imageUrl: "/images/events/free-fire-india.webp",
      gameId: ids["free-fire"],
      startsAt: new Date("2026-10-28T00:00:00+05:30"),
      endsAt: ist("2026-11-15"),
      sortOrder: 3,
    },
    {
      title: "Loot Week",
      summary: "Every order this week enters a draw for a 5,000 Diamond chest.",
      body: "Place any order between now and Sunday to get one entry per ₹100 spent. Winners are announced on our Instagram.",
      imageUrl: "/images/events/treasure.webp",
      startsAt: new Date(now - day),
      endsAt: new Date(now + 6 * day),
      sortOrder: 4,
    },
  ]);
}

/**
 * Demo deployments only: keep the demo in sync with the template on every deploy —
 * gold theme, official game art, fresh banners/events. Orders and prices are untouched.
 */
async function syncDemo(db: Db) {
  await db.update(siteSettings).set({ accentColor: "#f5b301", accentColor2: "#ffe29a" }).where(eq(siteSettings.id, 1));
  const ids: Record<string, string> = {};
  for (const g of CATALOGUE) {
    const [row] = await db
      .update(games)
      .set({ coverUrl: g.coverUrl, iconUrl: `/images/games/${g.slug}-icon.webp`, accentColor: null })
      .where(eq(games.slug, g.slug))
      .returning({ id: games.id });
    if (row) ids[g.slug] = row.id;
  }
  await db.delete(banners);
  await db.delete(events);
  await seedPromos(db, ids);
  console.log("↻ demo theme, game art, banners and events synced");
}

async function main() {
  // Used by `vercel-build`: seed automatically only on demo deployments, never on a real store.
  if (process.argv.includes("--only-if-demo") && process.env.DEMO_MODE !== "true") {
    console.log("• DEMO_MODE is off — skipping demo seed");
    process.exit(0);
  }
  const reset = process.argv.includes("--reset");
  const db = await getDb();

  await db.insert(siteSettings).values({ id: 1 }).onConflictDoNothing();
  await db
    .update(siteSettings)
    .set({
      supportEmail: "support@crystara.demo",
      instagram: "https://instagram.com/",
      announcement: "Demo store — payments run in test mode. No real money moves.",
    })
    .where(eq(siteSettings.id, 1));

  if (reset) {
    await db.delete(orders);
    await db.delete(events);
    await db.delete(banners);
    await db.delete(games); // cascades packages
    console.log("↺ catalogue + orders wiped");
  }

  const existing = await db.select({ id: games.id }).from(games).limit(1);
  if (existing.length && !reset) {
    console.log("• catalogue already seeded (use --reset to wipe)");
    if (process.env.DEMO_MODE === "true") await syncDemo(db);
  } else {
    const ids: Record<string, string> = {};
    for (const [i, g] of CATALOGUE.entries()) {
      const [row] = await db
        .insert(games)
        .values({
          slug: g.slug,
          name: g.name,
          publisher: g.publisher,
          tagline: g.tagline,
          description: `Top up ${g.currencyName} for ${g.name} in minutes. Pay with any UPI app and get an email receipt instantly.`,
          currencyName: g.currencyName,
          coverUrl: g.coverUrl,
          iconUrl: `/images/games/${g.slug}-icon.webp`,
          inputFields: g.fields,
          instructions: g.instructions,
          isFeatured: g.featured,
          sortOrder: i,
        })
        .returning({ id: games.id });
      ids[g.slug] = row.id;
      await db.insert(packages).values(
        g.packs.map(([name, quantity, bonus, rupees, compare, badge], j) => ({
          gameId: row.id,
          name,
          quantity,
          bonus,
          pricePaise: rs(rupees),
          comparePaise: compare ? rs(compare) : null,
          badge: badge ?? null,
          sortOrder: j,
        })),
      );
    }

    await seedPromos(db, ids);
    console.log(`✓ seeded ${CATALOGUE.length} games, banners and events`);
  }

  if (process.env.DEMO_MODE === "true") {
    const [demo] = await db.select({ id: admins.id }).from(admins).where(eq(admins.email, DEMO_ADMIN.email)).limit(1);
    if (demo) {
      // Refresh credentials so the demo always works with the current ENCRYPTION_KEY.
      await db
        .update(admins)
        .set({ passwordHash: await hashPassword(DEMO_ADMIN.password), totpSecretEnc: encrypt(generateTotpSecret()), lastTotpStep: 0, failedAttempts: 0, lockedUntil: null, isActive: true })
        .where(eq(admins.id, demo.id));
      console.log(`↻ demo admin credentials refreshed`);
    } else {
      await db.insert(admins).values({
        email: DEMO_ADMIN.email,
        name: "Demo Viewer",
        role: "owner",
        isDemo: true,
        passwordHash: await hashPassword(DEMO_ADMIN.password),
        totpSecretEnc: encrypt(generateTotpSecret()),
        totpEnabledAt: new Date(),
      });
      console.log(`✓ demo admin ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password} (2FA code is shown on the login page in demo mode)`);
    }
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
