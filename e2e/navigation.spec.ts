import { expect, test } from "@playwright/test";

/**
 * Regression: GSAP's pinned games rail used to break client-side navigation
 * away from the home page ("This page couldn't load"). Click through like a visitor.
 */
test("navigating from the home page to every section works", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  await page.locator('a[href="/g/mobile-legends"]').first().click();
  await expect(page.getByRole("heading", { name: /Mobile Legends/i })).toBeVisible();

  await page.locator('header a[href="/"]').click();
  await expect(page.getByRole("heading", { name: /Pick your game/i })).toBeAttached();
  await page.locator('a[href="/g/genshin-impact"]').first().click();
  await expect(page.getByRole("heading", { name: /Genshin Impact/i })).toBeVisible();

  for (const [href, heading] of [
    ["/track", /Track your order/i],
    ["/contact", /Contact us/i],
    ["/legal/refunds", /Refund/i],
    ["/legal/terms", /Terms of service/i],
    ["/legal/privacy", /Privacy policy/i],
  ] as const) {
    await page.locator(`a[href="${href}"]`).first().click();
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }

  expect(errors, errors.join("\n")).toEqual([]);
  await expect(page.getByText("This page couldn’t load")).toHaveCount(0);
});
