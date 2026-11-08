import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const orderStatus = pgEnum("order_status", [
  "pending_payment",
  "paid",
  "processing",
  "completed",
  "failed",
  "refunded",
  "cancelled",
]);
export const adminRole = pgEnum("admin_role", ["owner", "staff"]);
export const bannerPlacement = pgEnum("banner_placement", ["home", "game"]);
export const otpPurpose = pgEnum("otp_purpose", ["checkout", "track"]);

export type OrderStatus = (typeof orderStatus.enumValues)[number];
export type AdminRole = (typeof adminRole.enumValues)[number];

/** A field the customer must fill for a game, e.g. Player ID / Zone ID. */
export type GameField = {
  key: string; // machine key, e.g. "player_id"
  label: string; // "Player ID"
  placeholder?: string;
  /** Optional validation regex source (anchored automatically). */
  pattern?: string;
  /** If set, render a select with these options instead of a text input. */
  options?: string[];
};

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** Single-row white-label settings (id is always 1). */
export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey().default(1),
  brandName: text("brand_name").notNull().default("Crystara"),
  tagline: text("tagline").notNull().default("Instant game top-ups, paid by UPI."),
  logoUrl: text("logo_url"),
  accentColor: text("accent_color").notNull().default("#f5b301"),
  accentColor2: text("accent_color_2").notNull().default("#ffe29a"),
  supportEmail: text("support_email"),
  whatsapp: text("whatsapp"),
  instagram: text("instagram"),
  discord: text("discord"),
  telegram: text("telegram"),
  announcement: text("announcement"),
  termsText: text("terms_text"),
  privacyText: text("privacy_text"),
  refundText: text("refund_text"),
  maintenance: boolean("maintenance").notNull().default(false),
  updatedAt: timestamps.updatedAt,
});

export const games = pgTable(
  "games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    publisher: text("publisher"),
    tagline: text("tagline"),
    description: text("description"),
    currencyName: text("currency_name").notNull().default("Diamonds"),
    iconUrl: text("icon_url"),
    coverUrl: text("cover_url"),
    accentColor: text("accent_color"),
    inputFields: jsonb("input_fields").$type<GameField[]>().notNull().default([]),
    instructions: text("instructions"),
    isActive: boolean("is_active").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("games_active_idx").on(t.isActive, t.sortOrder)],
);

export const packages = pgTable(
  "packages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    quantity: integer("quantity").notNull(),
    bonus: integer("bonus").notNull().default(0),
    pricePaise: integer("price_paise").notNull(),
    comparePaise: integer("compare_paise"),
    badge: text("badge"),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("packages_game_idx").on(t.gameId, t.sortOrder)],
);

export const banners = pgTable("banners", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  imageUrl: text("image_url").notNull(),
  ctaLabel: text("cta_label"),
  ctaHref: text("cta_href"),
  gameId: uuid("game_id").references(() => games.id, { onDelete: "set null" }),
  placement: bannerPlacement("placement").notNull().default("home"),
  isActive: boolean("is_active").notNull().default(true),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const events = pgTable("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  summary: text("summary"),
  body: text("body"),
  imageUrl: text("image_url"),
  gameId: uuid("game_id").references(() => games.id, { onDelete: "set null" }),
  isActive: boolean("is_active").notNull().default(true),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const admins = pgTable("admins", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: adminRole("role").notNull().default("staff"),
  isActive: boolean("is_active").notNull().default(true),
  /** Shared buyer-demo account: can browse everything, can only change order statuses. */
  isDemo: boolean("is_demo").notNull().default(false),
  /** AES-GCM encrypted base32 TOTP secret. */
  totpSecretEnc: text("totp_secret_enc"),
  totpEnabledAt: timestamp("totp_enabled_at", { withTimezone: true }),
  /** Last accepted TOTP time-step, blocks code replay. */
  lastTotpStep: integer("last_totp_step").notNull().default(0),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  ...timestamps,
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    /** sha256(token) — the raw token only lives in the cookie. */
    id: text("id").primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    userAgentHash: text("user_agent_hash").notNull(),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("admin_sessions_admin_idx").on(t.adminId)],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    email: text("email").notNull(),
    gameId: uuid("game_id").references(() => games.id, { onDelete: "set null" }),
    packageId: uuid("package_id").references(() => packages.id, { onDelete: "set null" }),
    // Snapshots so editing/deleting catalogue never rewrites history.
    gameName: text("game_name").notNull(),
    packageName: text("package_name").notNull(),
    currencyName: text("currency_name").notNull(),
    quantity: integer("quantity").notNull(),
    playerFields: jsonb("player_fields")
      .$type<{ key: string; label: string; value: string }[]>()
      .notNull(),
    amountPaise: integer("amount_paise").notNull(),
    currency: text("currency").notNull().default("INR"),
    status: orderStatus("status").notNull().default("pending_payment"),
    provider: text("provider").notNull(),
    providerOrderId: text("provider_order_id").unique(),
    providerPaymentId: text("provider_payment_id"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    adminNote: text("admin_note"),
    fulfilledBy: uuid("fulfilled_by").references(() => admins.id, { onDelete: "set null" }),
    ipHash: text("ip_hash"),
    ...timestamps,
  },
  (t) => [
    index("orders_status_idx").on(t.status, t.createdAt),
    index("orders_email_idx").on(t.email),
  ],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatus("status").notNull(),
    note: text("note"),
    actor: text("actor").notNull(), // "system" | "webhook" | "customer" | "admin"
    adminId: uuid("admin_id").references(() => admins.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.createdAt)],
);

export const emailOtps = pgTable(
  "email_otps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    purpose: otpPurpose("purpose").notNull(),
    codeHash: text("code_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("email_otps_lookup_idx").on(t.email, t.purpose, t.createdAt)],
);

/** Fixed-window rate limit counters. */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    adminId: uuid("admin_id").references(() => admins.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity"),
    entityId: text("entity_id"),
    meta: jsonb("meta").$type<Record<string, unknown>>(),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_created_idx").on(t.createdAt)],
);

export type Game = typeof games.$inferSelect;
export type Package = typeof packages.$inferSelect;
export type Banner = typeof banners.$inferSelect;
export type GameEvent = typeof events.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Admin = typeof admins.$inferSelect;
export type SiteSettings = typeof siteSettings.$inferSelect;
