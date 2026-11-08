import { sql } from "drizzle-orm";
import { getDb } from "@/db";

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number };

/**
 * Fixed-window limiter stored in Postgres — one atomic upsert per call, works
 * across every serverless instance without needing Redis.
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const db = await getDb();
  const rows = await db.execute<{ count: number; reset_at: string | Date }>(sql`
    INSERT INTO rate_limits (key, count, reset_at)
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSec}))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.reset_at < now() THEN 1 ELSE rate_limits.count + 1 END,
      reset_at = CASE WHEN rate_limits.reset_at < now() THEN excluded.reset_at ELSE rate_limits.reset_at END
    RETURNING count, reset_at
  `);
  // postgres-js returns an array; PGlite returns { rows }
  const row = (Array.isArray(rows) ? rows[0] : (rows as unknown as { rows: typeof rows }).rows[0]) as {
    count: number;
    reset_at: string | Date;
  };
  const count = Number(row.count);
  const resetMs = new Date(row.reset_at).getTime();
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSec: Math.max(1, Math.ceil((resetMs - Date.now()) / 1000)),
  };
}

/** Check several limits; fails if any one is exceeded. */
export async function rateLimitAll(
  rules: { key: string; limit: number; windowSec: number }[],
): Promise<RateLimitResult> {
  let worst: RateLimitResult = { ok: true, remaining: Infinity, retryAfterSec: 0 };
  for (const r of rules) {
    const res = await rateLimit(r.key, r.limit, r.windowSec);
    if (!res.ok) return res;
    if (res.remaining < worst.remaining) worst = res;
  }
  return worst;
}
