"use client";

import { useState } from "react";
import type { SiteSettings } from "@/db/schema";
import { AdminForm, Field, FormMessage, ImageField, Input, SubmitButton, Textarea, Toggle } from "@/components/admin/ui";
import { saveSettings } from "../admin-actions";
import { uploadImage } from "../upload-action";

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-line py-8 first:pt-0 lg:grid-cols-[240px_1fr]">
      <div>
        <h2 className="text-[13px] font-semibold">{title}</h2>
        {description ? <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p> : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function ColorInput({ name, label, defaultValue }: { name: string; label: string; defaultValue: string }) {
  const [v, setV] = useState(defaultValue);
  return (
    <Field label={label} name={name}>
      <div className="flex gap-2">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(v) ? v : "#000000"} onChange={(e) => setV(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border border-line bg-ink p-1" aria-label={`${label} picker`} />
        <Input name={name} value={v} onChange={(e) => setV(e.target.value)} className="font-mono" />
      </div>
    </Field>
  );
}

export function SettingsForm({ s }: { s: SiteSettings }) {
  return (
    <AdminForm action={saveSettings}>
      <Section title="Brand" description="Your store's name and look. The logo replaces the default gem wordmark.">
        <Field label="Store name" name="brandName">
          <Input name="brandName" defaultValue={s.brandName} required />
        </Field>
        <Field label="Tagline" name="tagline">
          <Input name="tagline" defaultValue={s.tagline} required />
        </Field>
        <ColorInput name="accentColor" label="Primary accent" defaultValue={s.accentColor} />
        <ColorInput name="accentColor2" label="Secondary accent" defaultValue={s.accentColor2} />
        <div className="sm:col-span-2">
          <ImageField name="logoUrl" label="Logo (optional, wide PNG/WebP on transparent)" defaultValue={s.logoUrl} upload={uploadImage} aspect="aspect-[3/1]" />
        </div>
      </Section>

      <Section title="Announcement" description="A one-line message at the very top of the store. Leave empty to hide.">
        <Field label="Announcement bar" name="announcement" className="sm:col-span-2">
          <Input name="announcement" defaultValue={s.announcement ?? ""} maxLength={160} />
        </Field>
        <div className="sm:col-span-2">
          <Toggle name="maintenance" defaultChecked={s.maintenance} label="Maintenance mode — pause the storefront and new orders" />
        </div>
      </Section>

      <Section title="Support & social" description="Shown in the footer and on the Contact page. Razorpay requires visible contact details.">
        <Field label="Support email" name="supportEmail">
          <Input name="supportEmail" type="email" defaultValue={s.supportEmail ?? ""} />
        </Field>
        <Field label="WhatsApp number" name="whatsapp" hint="With country code, e.g. +91 98765 43210">
          <Input name="whatsapp" defaultValue={s.whatsapp ?? ""} />
        </Field>
        <Field label="Instagram URL" name="instagram">
          <Input name="instagram" defaultValue={s.instagram ?? ""} placeholder="https://instagram.com/…" />
        </Field>
        <Field label="Discord invite URL" name="discord">
          <Input name="discord" defaultValue={s.discord ?? ""} />
        </Field>
        <Field label="Telegram URL" name="telegram">
          <Input name="telegram" defaultValue={s.telegram ?? ""} />
        </Field>
      </Section>

      <Section title="Policies" description="Leave empty to use the built-in templates. Razorpay reviews these pages during activation.">
        <Field label="Terms of service" name="termsText" className="sm:col-span-2">
          <Textarea name="termsText" defaultValue={s.termsText ?? ""} className="min-h-32" />
        </Field>
        <Field label="Privacy policy" name="privacyText" className="sm:col-span-2">
          <Textarea name="privacyText" defaultValue={s.privacyText ?? ""} className="min-h-32" />
        </Field>
        <Field label="Refund policy" name="refundText" className="sm:col-span-2">
          <Textarea name="refundText" defaultValue={s.refundText ?? ""} className="min-h-32" />
        </Field>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-line bg-ink/90 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <SubmitButton>Save settings</SubmitButton>
        <FormMessage />
      </div>
    </AdminForm>
  );
}
