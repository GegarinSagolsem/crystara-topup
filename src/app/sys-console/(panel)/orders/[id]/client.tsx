"use client";

import { useState } from "react";
import { AdminForm, FormMessage, SubmitButton, Textarea } from "@/components/admin/ui";
import { updateOrderStatus } from "../actions";

export function CopyValue({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        } catch {
          /* clipboard blocked */
        }
      }}
      className="group inline-flex max-w-full items-center gap-2 rounded-md px-1.5 py-0.5 font-mono text-[13px] hover:bg-surface-3"
      title="Copy"
    >
      <span className="truncate">{value}</span>
      <span className="text-[10px] text-faint group-hover:text-muted">{copied ? "copied" : "copy"}</span>
    </button>
  );
}

export function StatusActions({ orderId, options }: { orderId: string; options: { value: string; label: string }[] }) {
  return (
    <AdminForm action={updateOrderStatus} className="space-y-3 p-4">
      <input type="hidden" name="orderId" value={orderId} />
      <Textarea name="note" placeholder="Optional note (shown to the customer on delivered/refunded emails)" maxLength={500} className="min-h-16" />
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <SubmitButton key={o.value} name="to" value={o.value} variant={o.value === "completed" ? "primary" : o.value === "refunded" || o.value === "cancelled" ? "danger" : "ghost"}>
            {o.value === "completed" ? "✓ Mark delivered" : `Mark ${o.label.toLowerCase()}`}
          </SubmitButton>
        ))}
      </div>
      <FormMessage />
    </AdminForm>
  );
}
