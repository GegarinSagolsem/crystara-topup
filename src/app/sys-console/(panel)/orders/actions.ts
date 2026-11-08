"use server";

import { z } from "zod";
import { orderStatus } from "@/db/schema";
import { ActionError, adminAction, str, type ActionState } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { adminSetStatus } from "@/lib/orders";

const schema = z.object({
  orderId: z.uuid(),
  to: z.enum(orderStatus.enumValues),
  note: z.string().max(500).optional(),
});

/** Staff + owners (and the demo account) can move orders through fulfilment. */
export async function updateOrderStatus(_: ActionState, fd: FormData): Promise<ActionState> {
  return adminAction({ role: "any", demo: true }, async (admin) => {
    const input = schema.parse({ orderId: str(fd, "orderId"), to: str(fd, "to"), note: str(fd, "note") || undefined });
    const res = await adminSetStatus(input.orderId, input.to, admin.id, input.note);
    if (!res.ok) throw new ActionError(res.error);
    await audit(admin.id, "order.status", "order", input.orderId, { to: input.to });
    return { ok: true, message: "Order updated — customer notified" };
  });
}
