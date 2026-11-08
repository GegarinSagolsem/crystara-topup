"use client";

import { useState } from "react";
import clsx from "clsx";
import { AdminForm, Field, FormMessage, Input, Select, SubmitButton, useFormResult } from "@/components/admin/ui";
import { createStaff, staffAction } from "../admin-actions";

type Row = {
  id: string;
  email: string;
  name: string;
  role: "owner" | "staff";
  isActive: boolean;
  isDemo: boolean;
  totp: boolean;
  locked: boolean;
  lastLogin: string;
};

/** Shows a one-time credential returned by the server action. */
function Credential() {
  const state = useFormResult();
  const d = state?.ok ? state.data : undefined;
  if (!d?.password) return null;
  return (
    <div className="mt-3 rounded-lg border border-warn/40 bg-warn/10 p-3 text-xs">
      <p className="text-warn">{String(d.note)}</p>
      <p className="mt-2 font-mono text-[13px] text-fg">
        {String(d.email)} · {String(d.password)}
      </p>
    </div>
  );
}

export function StaffManager({ rows, meId }: { rows: Row[]; meId: string }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-surface/60">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-[13px] font-semibold">Accounts</h2>
          <button type="button" onClick={() => setAdding((a) => !a)} className="h-8 rounded-lg bg-fg px-3 text-xs font-medium text-ink">
            {adding ? "Close" : "Add person"}
          </button>
        </div>
        {adding ? (
          <div className="border-b border-line bg-ink/50 p-4">
            <AdminForm action={createStaff} className="grid gap-3 sm:grid-cols-[1fr_1fr_140px_auto] sm:items-end">
              <Field label="Name" name="name">
                <Input name="name" required />
              </Field>
              <Field label="Email" name="email">
                <Input name="email" type="email" required />
              </Field>
              <Field label="Role" name="role">
                <Select name="role" defaultValue="staff">
                  <option value="staff">Staff</option>
                  <option value="owner">Owner</option>
                </Select>
              </Field>
              <SubmitButton>Create</SubmitButton>
              <div className="sm:col-span-4">
                <FormMessage />
                <Credential />
              </div>
            </AdminForm>
          </div>
        ) : null}
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className={clsx("flex flex-wrap items-center gap-3 px-4 py-3", !r.isActive && "opacity-50")}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">
                  {r.name} {r.id === meId ? <span className="text-faint">(you)</span> : null}
                </p>
                <p className="truncate text-[11px] text-faint">
                  {r.email} · last sign-in {r.lastLogin}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] uppercase tracking-wider">
                <span className="rounded border border-line px-1.5 py-0.5 text-muted">{r.role}</span>
                {r.isDemo ? <span className="rounded border border-warn/40 px-1.5 py-0.5 text-warn">demo</span> : null}
                <span className={clsx("rounded border px-1.5 py-0.5", r.totp ? "border-success/40 text-success" : "border-warn/40 text-warn")}>{r.totp ? "2FA on" : "2FA pending"}</span>
                {r.locked ? <span className="rounded border border-danger/40 px-1.5 py-0.5 text-danger">locked</span> : null}
                {!r.isActive ? <span className="rounded border border-line px-1.5 py-0.5 text-faint">disabled</span> : null}
              </div>
              {r.id !== meId ? (
                <AdminForm action={staffAction} className="flex w-full flex-wrap items-center gap-1 sm:w-auto">
                  <input type="hidden" name="id" value={r.id} />
                  {r.locked ? <Op op="unlock" label="Unlock" /> : null}
                  <Op op={r.isActive ? "deactivate" : "activate"} label={r.isActive ? "Disable" : "Enable"} />
                  <Op op={r.role === "owner" ? "makeStaff" : "makeOwner"} label={r.role === "owner" ? "Make staff" : "Make owner"} />
                  <Op op="resetPassword" label="Reset password" />
                  <Op op="reset2fa" label="Reset 2FA" />
                  <div className="w-full">
                    <FormMessage className="text-xs" />
                    <Credential />
                  </div>
                </AdminForm>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Op({ op, label }: { op: string; label: string }) {
  return (
    <SubmitButton name="op" value={op} variant={op === "deactivate" || op === "reset2fa" ? "danger" : "ghost"} className="!h-7 !px-2 !text-[11px]">
      {label}
    </SubmitButton>
  );
}
