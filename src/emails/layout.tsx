import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

export type EmailBrand = { brandName: string; accent: string; supportEmail?: string | null; appUrl: string };

export function EmailLayout({ brand, preview, children }: { brand: EmailBrand; preview: string; children: ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#0a0907", fontFamily: "Inter, Segoe UI, Helvetica, Arial, sans-serif", margin: 0, padding: "32px 12px" }}>
        <Container style={{ maxWidth: 520, margin: "0 auto", backgroundColor: "#13110d", borderRadius: 16, border: "1px solid #2a2419", overflow: "hidden" }}>
          <Section style={{ height: 4, background: brand.accent }} />
          <Section style={{ padding: "28px 32px 8px" }}>
            <Text style={{ margin: 0, color: "#ffffff", fontSize: 18, fontWeight: 700, letterSpacing: "-0.01em" }}>{brand.brandName}</Text>
          </Section>
          <Section style={{ padding: "0 32px 28px" }}>{children}</Section>
          <Hr style={{ borderColor: "#2a2419", margin: 0 }} />
          <Section style={{ padding: "18px 32px 24px" }}>
            <Text style={{ margin: 0, color: "#a99f8b", fontSize: 12, lineHeight: "18px" }}>
              You received this because this address was used on {brand.appUrl.replace(/^https?:\/\//, "")}.
              {brand.supportEmail ? ` Questions? Reply or write to ${brand.supportEmail}.` : ""}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const text = { color: "#e7dfcf", fontSize: 15, lineHeight: "24px", margin: "12px 0" } as const;
export const muted = { color: "#a99f8b", fontSize: 13, lineHeight: "20px", margin: "4px 0" } as const;
