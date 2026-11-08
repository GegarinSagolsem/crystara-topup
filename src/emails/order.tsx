import { Button, Column, Heading, Row, Section, Text } from "@react-email/components";
import { EmailLayout, muted, text, type EmailBrand } from "./layout";

export type OrderEmailData = {
  code: string;
  gameName: string;
  packageName: string;
  amount: string;
  playerFields: { label: string; value: string }[];
  paymentId?: string | null;
  date: string;
};

const HEADLINES = {
  paid: { title: "Payment received", body: "Thanks! Your order is in the queue and our team will deliver it shortly." },
  processing: { title: "We're on it", body: "Your top-up is being processed right now." },
  completed: { title: "Delivered ✓", body: "Your top-up has been delivered to your game account. Enjoy!" },
  refunded: { title: "Order refunded", body: "This order was refunded. It can take 5–7 working days to reflect in your account." },
} as const;

export type OrderEmailKind = keyof typeof HEADLINES;

function Line({ label, value }: { label: string; value: string }) {
  return (
    <Row>
      <Column style={{ color: "#a99f8b", fontSize: 13, padding: "6px 0" }}>{label}</Column>
      <Column style={{ color: "#fff", fontSize: 13, padding: "6px 0", textAlign: "right" }}>{value}</Column>
    </Row>
  );
}

export function OrderEmail({ brand, kind, order, trackUrl, note }: { brand: EmailBrand; kind: OrderEmailKind; order: OrderEmailData; trackUrl: string; note?: string | null }) {
  const h = HEADLINES[kind];
  return (
    <EmailLayout brand={brand} preview={`${h.title} — order ${order.code}`}>
      <Heading as="h1" style={{ color: "#fff", fontSize: 22, margin: "8px 0 4px" }}>{h.title}</Heading>
      <Text style={text}>{h.body}</Text>
      {note ? <Text style={{ ...text, color: "#fff" }}>Note from the team: {note}</Text> : null}
      <Section style={{ background: "#0a0907", border: "1px solid #2a2419", borderRadius: 12, padding: "14px 18px", margin: "16px 0" }}>
        <Line label="Order" value={order.code} />
        <Line label="Game" value={order.gameName} />
        <Line label="Pack" value={order.packageName} />
        {order.playerFields.map((f) => (
          <Line key={f.label} label={f.label} value={f.value} />
        ))}
        <Line label="Date" value={order.date} />
        {order.paymentId ? <Line label="Payment ID" value={order.paymentId} /> : null}
        <Row>
          <Column style={{ color: "#fff", fontSize: 15, fontWeight: 700, paddingTop: 10, borderTop: "1px solid #2a2419" }}>Total paid</Column>
          <Column style={{ color: "#fff", fontSize: 15, fontWeight: 700, paddingTop: 10, borderTop: "1px solid #2a2419", textAlign: "right" }}>{order.amount}</Column>
        </Row>
      </Section>
      <Button href={trackUrl} style={{ background: brand.accent, color: "#0a0907", borderRadius: 10, padding: "12px 20px", fontSize: 14, fontWeight: 600 }}>
        Track this order
      </Button>
      <Text style={{ ...muted, marginTop: 16 }}>Keep this email as your receipt.</Text>
    </EmailLayout>
  );
}
