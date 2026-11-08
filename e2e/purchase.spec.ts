import { expect, test } from "@playwright/test";

const ADMIN_PATH = process.env.ADMIN_PATH ?? "dev-console-local";

test("customer buys a pack, tracks it, and an admin delivers it", async ({ page, browser }, info) => {
  const email = `buyer+${info.project.name}-${Date.now()}@example.com`;

  // --- Storefront: pick game, enter ID, pick pack
  await page.goto("/g/free-fire");
  await page.getByLabel("Player ID").fill("123456789");
  await page.getByRole("radio").filter({ hasText: "341" }).click();

  // --- Email OTP (demo mode shows the code on screen)
  await page.getByLabel("Email for your receipt").fill(email);
  await page.getByRole("button", { name: "Send code" }).click();
  const demo = page.getByText(/Your code is \d{6}/);
  await expect(demo).toBeVisible();
  const code = (await demo.textContent())!.match(/\d{6}/)![0];
  await page.getByLabel("6-digit code").fill(code);
  await expect(page.getByText(/Verified ·/)).toBeVisible();

  // --- Pay (mock UPI sheet)
  await expect(page.getByText("₹240").first()).toBeVisible();
  await page.getByRole("button", { name: "Pay with UPI" }).click();
  await expect(page.getByText("TEST MODE", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Approve in/ }).click();
  await expect(page.getByRole("heading", { name: "Payment received" })).toBeVisible();
  const orderCode = (await page.getByText(/^TP-[A-Z0-9]{8}$/).textContent())!.trim();
  expect(orderCode).toMatch(/^TP-[A-Z0-9]{8}$/);

  // --- Track (email already verified in this browser → auto lookup)
  await page.goto(`/track?code=${orderCode}`);
  await expect(page.getByText("341 Diamonds")).toBeVisible();
  await expect(page.getByText("Paid").first()).toBeVisible();

  if (info.project.name !== "desktop") return;

  // --- Admin (fresh browser, demo account, demo 2FA helper)
  const ctx = await browser.newContext();
  const admin = await ctx.newPage();
  await admin.goto(`/${ADMIN_PATH}`);
  await admin.getByLabel("Email").fill("demo@crystara.demo");
  await admin.getByLabel("Password").fill("Demo-Store-2026!");
  await admin.getByRole("button", { name: "Continue" }).click();
  await admin.getByRole("button", { name: "Demo: fill the current code" }).click();
  await admin.getByRole("button", { name: "Verify" }).click();
  await expect(admin).toHaveURL(new RegExp(`/${ADMIN_PATH}/dashboard$`));

  await admin.goto(`/${ADMIN_PATH}/orders?q=${orderCode}&status=all`);
  await admin.getByRole("link", { name: orderCode }).click();
  await expect(admin.getByText("123456789").first()).toBeVisible();
  await admin.getByRole("button", { name: "✓ Mark delivered" }).click();
  await expect(admin.getByText("Order updated — customer notified")).toBeVisible();

  // Demo account cannot edit the catalogue
  await admin.goto(`/${ADMIN_PATH}/settings`);
  await admin.getByRole("button", { name: "Save settings" }).click();
  await expect(admin.getByText(/demo account is read-only/i)).toBeVisible();
  await ctx.close();

  // Customer sees it delivered
  await page.reload();
  await expect(page.getByText("Delivered").first()).toBeVisible();
});
