import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

export type EmailBrand = { brandName: string; accent: string; supportEmail?: string | null; appUrl: string };

export function EmailLayout({ brand, preview, children }: { brand: EmailBrand; preview: string; children: ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#0b0b12", fontFamily: "Inter, Segoe UI, Helvetica, Arial, sans-serif", margin: 0, padding: "32px 12px" }}>
        <Container style={{ maxWidth: 520, margin: "0 auto", backgroundColor: "#13131d", borderRadius: 16, border: "1px solid #24243a", overflow: "hidden" }}>
          <Section style={{ height: 4, background: brand.accent }} />
          <Section style={{ padding: "28px 32px 8px" }}>
            <Text style={{ margin: 0, color: "#ffffff", fontSize: 18, fontWeight: 700, letterSpacing: "-0.01em" }}>{brand.brandName}</Text>
          </Section>
          <Section style={{ padding: "0 32px 28px" }}>{children}</Section>
          <Hr style={{ borderColor: "#24243a", margin: 0 }} />
          <Section style={{ padding: "18px 32px 24px" }}>
            <Text style={{ margin: 0, color: "#8b8ba7", fontSize: 12, lineHeight: "18px" }}>
              You received this because this address was used on {brand.appUrl.replace(/^https?:\/\//, "")}.
              {brand.supportEmail ? ` Questions? Reply or write to ${brand.supportEmail}.` : ""}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const text = { color: "#d6d6e7", fontSize: 15, lineHeight: "24px", margin: "12px 0" } as const;
export const muted = { color: "#8b8ba7", fontSize: 13, lineHeight: "20px", margin: "4px 0" } as const;
