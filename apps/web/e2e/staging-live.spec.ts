import { expect, test } from "@playwright/test";

test.skip(!process.env.PLAYWRIGHT_BASE_URL, "Live staging acceptance runs only after a staging deployment.");

const routes = [
  { path: "/sa/ar", locale: "ar", market: "sa" },
  { path: "/sa/en", locale: "en", market: "sa" },
  { path: "/eg/ar", locale: "ar", market: "eg" },
  { path: "/eg/en", locale: "en", market: "eg" }
] as const;

test.describe("live staging acceptance", () => {
  for (const route of routes) {
    test(`renders the published ${route.market.toUpperCase()} / ${route.locale.toUpperCase()} homepage`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response, "The browser must receive a document response").not.toBeNull();
      expect(response!.status()).toBe(200);
      await expect(page.locator("body")).not.toBeEmpty();
      await expect(page.locator("html")).toHaveAttribute("lang", route.locale);
      await expect(page.locator("html")).toHaveAttribute("dir", route.locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("header")).toBeVisible();
      await expect(page.locator("main")).toBeVisible();
    });
  }

  test("admin login page is served and exposes credential inputs", async ({ page }) => {
    const response = await page.goto("/admin/login");
    expect(response).not.toBeNull();
    expect(response!.status()).toBe(200);
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });
});
