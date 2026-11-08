/**
 * Create (or reset) an admin account from the command line.
 *
 *   npm run admin:create -- --email you@example.com --name "Your Name" [--role owner|staff]
 *
 * A strong random password is generated and printed once, together with a
 * QR code to scan in Google Authenticator / Authy. There is intentionally no
 * web sign-up for admins.
 */
import "./_env";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import QRCode from "qrcode";
import { getDb } from "../src/db";
import { admins, adminSessions } from "../src/db/schema";
import { hashPassword } from "../src/lib/auth/password";
import { generateTotpSecret, otpauthUri } from "../src/lib/auth/totp";
import { encrypt } from "../src/lib/crypto";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function strongPassword(): string {
  // 20 chars from a mixed alphabet => ~118 bits
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#%^*-_=+";
  const bytes = randomBytes(40);
  let out = "";
  for (const b of bytes) {
    if (b < Math.floor(256 / alphabet.length) * alphabet.length) out += alphabet[b % alphabet.length];
    if (out.length === 20) break;
  }
  return out + "aZ9!"; // guarantee every class
}

async function main() {
  const email = arg("email")?.trim().toLowerCase();
  const name = arg("name") ?? "Owner";
  const role = (arg("role") ?? "owner") as "owner" | "staff";
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error('Usage: npm run admin:create -- --email you@example.com --name "Your Name" [--role owner|staff]');
    process.exit(1);
  }
  if (role !== "owner" && role !== "staff") throw new Error("role must be owner or staff");

  const db = await getDb();
  const password = strongPassword();
  const secret = generateTotpSecret();
  const values = {
    email,
    name,
    role,
    passwordHash: await hashPassword(password),
    totpSecretEnc: encrypt(secret),
    totpEnabledAt: new Date(),
    lastTotpStep: 0,
    failedAttempts: 0,
    lockedUntil: null,
    isActive: true,
    isDemo: false,
  };

  const [existing] = await db.select({ id: admins.id }).from(admins).where(eq(admins.email, email)).limit(1);
  if (existing) {
    await db.update(admins).set(values).where(eq(admins.id, existing.id));
    await db.delete(adminSessions).where(eq(adminSessions.adminId, existing.id));
    console.log(`\n↻ Reset credentials for existing admin ${email} (all sessions revoked)`);
  } else {
    await db.insert(admins).values(values);
    console.log(`\n✓ Created ${role} ${email}`);
  }

  const brand = process.env.BRAND_NAME ?? "Store Admin";
  const uri = otpauthUri(secret, email, brand);
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const path = process.env.ADMIN_PATH ?? "dev-console-local";

  console.log("\n  Admin URL : " + `${base}/${path}`);
  console.log("  Email     : " + email);
  console.log("  Password  : " + password);
  console.log("\n  Scan this with Google Authenticator / Authy / 1Password:\n");
  console.log(await QRCode.toString(uri, { type: "terminal", small: true }));
  console.log("  Or enter the key manually: " + secret);
  console.log("\n  ⚠ This is shown only once. Store the password in a password manager.\n");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
