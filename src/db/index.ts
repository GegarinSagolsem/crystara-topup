import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Database client.
 *
 * - With DATABASE_URL (Neon / any Postgres): postgres.js driver.
 * - Without it (local dev / tests): embedded PGlite stored in ./.data/pglite,
 *   so the project runs with zero external services.
 *
 * Both expose the same Drizzle query API; we type it as the postgres-js flavour.
 */
export type DB = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __db?: DB; __dbInit?: Promise<DB> };

async function create(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = postgres(url, {
      max: process.env.VERCEL ? 1 : 10,
      prepare: false, // compatible with pgbouncer / Neon pooled URLs
      idle_timeout: 20,
    });
    return drizzlePostgres(client, { schema });
  }
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
    throw new Error("DATABASE_URL is required in production");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const dir = process.env.PGLITE_DIR ?? "./.data/pglite";
  if (dir !== "memory://") {
    const fs = await import("node:fs");
    fs.mkdirSync(dir, { recursive: true });
    acquireLock(fs, `${dir}.lock`);
  }
  const client = new PGlite(dir);
  return drizzle(client, { schema }) as unknown as DB;
}

/**
 * The embedded database is single-process. Two processes writing to it at once
 * (e.g. `npm run db:seed` while `npm run dev` is running) corrupts it, so we
 * hold a PID lockfile and fail loudly instead.
 */
function acquireLock(fs: typeof import("node:fs"), file: string) {
  try {
    const pid = Number(fs.readFileSync(file, "utf8"));
    if (pid && pid !== process.pid) {
      let alive = false;
      try {
        process.kill(pid, 0);
        alive = true;
      } catch {
        /* stale lock */
      }
      if (alive) {
        throw new Error(
          `The local database is in use by another process (pid ${pid}). Stop "npm run dev" before running database scripts, or set DATABASE_URL to use Postgres.`,
        );
      }
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
  fs.writeFileSync(file, String(process.pid));
  const release = () => {
    try {
      if (fs.readFileSync(file, "utf8") === String(process.pid)) fs.unlinkSync(file);
    } catch {
      /* already gone */
    }
  };
  process.once("exit", release);
}

export async function getDb(): Promise<DB> {
  if (globalForDb.__db) return globalForDb.__db;
  globalForDb.__dbInit ??= create().then((d) => (globalForDb.__db = d));
  return globalForDb.__dbInit;
}

export { schema };
