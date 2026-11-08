import type { OrderStatus } from "@/db/schema";

/** Allowed status transitions. Anything not listed is rejected. */
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["paid", "failed", "cancelled"],
  failed: ["paid", "cancelled"], // a late captured payment can still land
  paid: ["processing", "completed", "refunded"],
  processing: ["completed", "refunded", "paid"],
  completed: ["refunded"],
  refunded: [],
  cancelled: [],
};

/** Transitions an admin may trigger by hand. Payment states only come from the gateway. */
export const ADMIN_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  paid: ["processing", "completed", "refunded"],
  processing: ["completed", "refunded", "paid"],
  completed: ["refunded"],
  pending_payment: ["cancelled"],
};

export const canTransition = (from: OrderStatus, to: OrderStatus) => TRANSITIONS[from].includes(to);

export const canAdminTransition = (from: OrderStatus, to: OrderStatus) =>
  (ADMIN_TRANSITIONS[from] ?? []).includes(to) && canTransition(from, to);

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid — in queue",
  processing: "Processing",
  completed: "Delivered",
  failed: "Payment failed",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

/** Statuses the customer gets an email for. */
export const NOTIFY_STATUSES: OrderStatus[] = ["paid", "processing", "completed", "refunded"];
