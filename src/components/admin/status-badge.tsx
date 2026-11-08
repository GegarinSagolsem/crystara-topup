import clsx from "clsx";
import type { OrderStatus } from "@/db/schema";
import { STATUS_LABEL } from "@/lib/order-status";

const TONE: Record<OrderStatus, string> = {
  pending_payment: "border-line-strong text-faint",
  paid: "border-warn/40 bg-warn/10 text-warn",
  processing: "border-accent-2/40 bg-accent-2/10 text-accent-2",
  completed: "border-success/40 bg-success/10 text-success",
  failed: "border-danger/30 text-danger/80",
  refunded: "border-line-strong text-muted",
  cancelled: "border-line text-faint",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium", TONE[status])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}
