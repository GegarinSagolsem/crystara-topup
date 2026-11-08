import "server-only";
import type { ReactElement } from "react";
import { render } from "@react-email/render";
import { Resend } from "resend";
import { appUrl, emailMode, env } from "./env";
import { getSettings } from "./settings";
import type { EmailBrand } from "@/emails/layout";

export async function emailBrand(): Promise<EmailBrand> {
  const s = await getSettings();
  return { brandName: s.brandName, accent: s.accentColor, supportEmail: s.supportEmail, appUrl: appUrl() };
}

let client: Resend | null = null;

/** Sends an email. Never throws — a mail outage must not break checkout. */
export async function sendEmail(to: string, subject: string, element: ReactElement): Promise<boolean> {
  try {
    const html = await render(element);
    if (emailMode() === "console") {
      const plain = await render(element, { plainText: true });
      console.info(`\n[email:console] to=${to} subject="${subject}"\n${plain.slice(0, 1200)}\n`);
      return true;
    }
    client ??= new Resend(env().RESEND_API_KEY);
    const brand = await emailBrand();
    const from = env().EMAIL_FROM ?? `${brand.brandName} <onboarding@resend.dev>`;
    const { error } = await client.emails.send({ from, to, subject, html });
    if (error) {
      console.error("[email] send failed:", error.name);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] send error:", (err as Error).message);
    return false;
  }
}
