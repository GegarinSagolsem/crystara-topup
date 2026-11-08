import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { and, eq, lt, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { adminSessions, admins, type Admin } from "@/db/schema";
import { randomToken, sha256 } from "@/lib/crypto";
import { clientIpHash, userAgentHash } from "@/lib/request";
import { SESSION_ABSOLUTE_MS, SESSION_COOKIE, SESSION_IDLE_MS } from "./constants";

const secure = process.env.NODE_ENV === "production";

export async function createSession(adminId: string): Promise<void> {
  const db = await getDb();
  const token = randomToken(32);
  const now = Date.now();
  await db.insert(adminSessions).values({
    id: sha256(token),
    adminId,
    userAgentHash: await userAgentHash(),
    ipHash: await clientIpHash(),
    expiresAt: new Date(now + SESSION_ABSOLUTE_MS),
  });
  // opportunistic cleanup of expired sessions
  await db.delete(adminSessions).where(lt(adminSessions.expiresAt, new Date(now)));

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_ABSOLUTE_MS / 1000,
  });
}

export type CurrentAdmin = Pick<Admin, "id" | "email" | "name" | "role">;

/** Returns the signed-in admin or null. Cached per request. */
export const getCurrentAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const db = await getDb();
  const id = sha256(token);
  const [row] = await db
    .select({
      sessionId: adminSessions.id,
      expiresAt: adminSessions.expiresAt,
      lastSeenAt: adminSessions.lastSeenAt,
      uaHash: adminSessions.userAgentHash,
      admin: { id: admins.id, email: admins.email, name: admins.name, role: admins.role, isActive: admins.isActive },
    })
    .from(adminSessions)
    .innerJoin(admins, eq(admins.id, adminSessions.adminId))
    .where(eq(adminSessions.id, id))
    .limit(1);
  if (!row) return null;

  const now = Date.now();
  const expired =
    row.expiresAt.getTime() < now ||
    row.lastSeenAt.getTime() + SESSION_IDLE_MS < now ||
    !row.admin.isActive ||
    row.uaHash !== (await userAgentHash());
  if (expired) {
    await db.delete(adminSessions).where(eq(adminSessions.id, id));
    return null;
  }
  if (now - row.lastSeenAt.getTime() > 60_000) {
    await db.update(adminSessions).set({ lastSeenAt: new Date(now) }).where(eq(adminSessions.id, id));
  }
  const { isActive: _ignored, ...admin } = row.admin;
  void _ignored;
  return admin;
});

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(adminSessions).where(eq(adminSessions.id, sha256(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export async function revokeAllSessions(adminId: string, exceptCurrent = false): Promise<void> {
  const db = await getDb();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const keep = exceptCurrent && token ? sha256(token) : null;
  await db
    .delete(adminSessions)
    .where(keep ? and(eq(adminSessions.adminId, adminId), ne(adminSessions.id, keep)) : eq(adminSessions.adminId, adminId));
}
