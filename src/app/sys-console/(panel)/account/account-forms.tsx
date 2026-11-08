"use client";

import { AdminForm, Field, FormMessage, Input, SubmitButton } from "@/components/admin/ui";
import { changePassword, signOutOthers } from "../admin-actions";

export function AccountForms({ sessions }: { sessions: number }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-line bg-surface/60 p-4">
        <h2 className="text-[13px] font-semibold">Change password</h2>
        <p className="mt-1 text-xs text-muted">At least 12 characters mixing three of: lowercase, uppercase, numbers, symbols.</p>
        <AdminForm action={changePassword} resetOnSuccess className="mt-4 space-y-3">
          <Field label="Current password" name="current">
            <Input name="current" type="password" autoComplete="current-password" required />
          </Field>
          <Field label="New password" name="next">
            <Input name="next" type="password" autoComplete="new-password" required />
          </Field>
          <Field label="Confirm new password" name="confirm">
            <Input name="confirm" type="password" autoComplete="new-password" required />
          </Field>
          <div className="flex items-center gap-3">
            <SubmitButton>Update password</SubmitButton>
            <FormMessage />
          </div>
        </AdminForm>
      </section>

      <section className="self-start rounded-xl border border-line bg-surface/60 p-4">
        <h2 className="text-[13px] font-semibold">Sessions</h2>
        <p className="mt-1 text-xs text-muted">
          You&apos;re signed in on {sessions} {sessions === 1 ? "device" : "devices"}. Sessions expire after 30 minutes idle or 8 hours total.
        </p>
        <AdminForm action={signOutOthers} className="mt-4 flex items-center gap-3">
          <SubmitButton variant="ghost">Sign out other devices</SubmitButton>
          <FormMessage />
        </AdminForm>
        <p className="mt-6 text-xs text-faint">Lost your authenticator? Ask an owner to reset your 2-step verification from the Staff page.</p>
      </section>
    </div>
  );
}
