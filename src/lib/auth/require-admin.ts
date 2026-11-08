import "server-only";
import { notFound } from "next/navigation";
import type { AdminRole } from "@/db/schema";
import { getCurrentAdmin, type CurrentAdmin } from "./session";

/**
 * Gate for every admin page and server action. Unauthenticated or
 * under-privileged requests get a plain 404 so the panel stays invisible.
 */
export async function requireAdmin(role: AdminRole | "any" = "any"): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) notFound();
  if (role === "owner" && admin.role !== "owner") notFound();
  return admin;
}
