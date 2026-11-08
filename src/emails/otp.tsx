import { Heading, Section, Text } from "@react-email/components";
import { EmailLayout, muted, text, type EmailBrand } from "./layout";

export function OtpEmail({ brand, code, purpose }: { brand: EmailBrand; code: string; purpose: "checkout" | "track" }) {
  const what = purpose === "checkout" ? "confirm your email for this top-up" : "view your order";
  return (
    <EmailLayout brand={brand} preview={`${code} is your ${brand.brandName} code`}>
      <Heading as="h1" style={{ color: "#fff", fontSize: 22, margin: "8px 0 4px" }}>Your verification code</Heading>
      <Text style={text}>Use this code to {what}. It expires in 10 minutes.</Text>
      <Section style={{ background: "#0a0907", border: "1px solid #2a2419", borderRadius: 12, padding: "18px 0", textAlign: "center", margin: "16px 0" }}>
        <Text style={{ color: "#fff", fontSize: 34, letterSpacing: "0.4em", fontWeight: 700, margin: 0, fontFamily: "ui-monospace, Menlo, Consolas, monospace" }}>{code}</Text>
      </Section>
      <Text style={muted}>Didn&apos;t request this? You can safely ignore this email — nobody can use it without the code.</Text>
    </EmailLayout>
  );
}
