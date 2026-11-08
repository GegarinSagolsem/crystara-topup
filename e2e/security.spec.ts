import { expect, test } from "@playwright/test";

const ADMIN_PATH = process.env.ADMIN_PATH ?? "dev-console-local";

test.describe("hidden admin", () => {
  test("internal admin route and admin sub-pages 404 without a session", async ({ request }) => {
    for (const path of ["/sys-console", "/sys-console/dashboard", `/${ADMIN_PATH}/dashboard`, `/${ADMIN_PATH}/orders`, "/admin", "/wp-admin"]) {
      const res = await request.get(path);
      // 404 from the app, or 403 when Vercel's firewall blocks scanner paths first.
      expect([403, 404], path).toContain(res.status());
      if (res.status() === 403) expect(res.headers()["x-vercel-mitigated"], path).toBe("deny");
    }
  });

  test("admin login page is noindex + no-store", async ({ request }) => {
    const res = await request.get(`/${ADMIN_PATH}`);
    expect(res.status()).toBe(200);
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    expect(res.headers()["cache-control"]).toContain("no-store");
  });

  test("wrong password is rejected with a generic message", async ({ page }) => {
    await page.goto(`/${ADMIN_PATH}`);
    await page.getByLabel("Email").fill("nobody@example.com");
    await page.getByLabel("Password").fill("wrong-password-123");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/Invalid email or password/)).toBeVisible();
  });
});

test.describe("headers", () => {
  test("security headers + nonce CSP on pages", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["strict-transport-security"]).toContain("max-age=");
    expect(h["x-powered-by"]).toBeUndefined();
  });
});

test.describe("api hardening", () => {
  const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";

  test("cross-origin JSON posts are refused", async ({ request }) => {
    const res = await request.post("/api/otp/send", {
      data: { email: "x@example.com", purpose: "checkout" },
      headers: { origin: "https://evil.example" },
    });
    expect(res.status()).toBe(400);
  });

  test("checkout requires a verified email", async ({ request }) => {
    const res = await request.post("/api/checkout", {
      data: { gameSlug: "free-fire", packageId: "00000000-0000-4000-8000-000000000000", fields: { player_id: "123456789" } },
      headers: { origin: base },
    });
    expect(res.status()).toBe(401);
  });

  test("forged payment signature is rejected", async ({ request }) => {
    const res = await request.post("/api/checkout/verify", {
      data: { providerOrderId: "mock_abc", paymentId: "pay_x", signature: "forged" },
      headers: { origin: base },
    });
    expect(res.status()).toBe(400);
  });

  test("track never leaks orders without email verification", async ({ request }) => {
    const res = await request.post("/api/track", { data: { code: "TP-AAAAAAAA" }, headers: { origin: base } });
    expect(res.status()).toBe(401);
  });

  test("webhook is closed when Razorpay isn't configured", async ({ request }) => {
    const res = await request.post("/api/webhooks/razorpay", { data: "{}" });
    expect([401, 404]).toContain(res.status());
  });
});
