import "server-only";
import { getDb } from "@/db";
import { auditLog } from "@/db/schema";
import { clientIpHash } from "./request";

export async function audit(
  adminId: string | null,
  action: string,
  entity?: string,
  entityId?: string,
  meta?: Record<string, unknown>,
): Promise<void> {
  const db = await getDb();
  await db.insert(auditLog).values({ adminId, action, entity, entityId, meta, ipHash: await clientIpHash() });
}
