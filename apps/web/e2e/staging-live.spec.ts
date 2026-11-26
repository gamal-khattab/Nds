import { expect, test } from "@playwright/test";


const routes = [
  { path: "/sa/ar", locale: "ar", market: "sa" },
  { path: "/sa/en", locale: "en", market: "sa" },
  { path: "/eg/ar", locale: "ar", market: "eg" },
  { path: "/eg/en", locale: "en", market: "eg" }
] as const;

test.describe("live staging acceptance", () => {
  test.skip(!process.env.PLAYWRIGHT_BASE_URL, "Live staging acceptance runs only after a staging deployment.");
  for (const route of routes) {
    test(`renders the published ${route.market.toUpperCase()} / ${route.locale.toUpperCase()} homepage`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response, "The browser must receive a document response").not.toBeNull();
      expect(response!.status()).toBe(200);
      await expect(page.locator("body")).not.toBeEmpty();
      await expect(page.locator("main")).toBeVisible();
      await expect(page.locator("main")).toHaveAttribute("lang", route.locale);
      await expect(page.locator("main")).toHaveAttribute("dir", route.locale === "ar" ? "rtl" : "ltr");
    });
  }

  test("Super Admin can authenticate and open the real dashboard", async ({ page }) => {
    const email = process.env.STAGING_SUPER_ADMIN_EMAIL;
    const password = process.env.STAGING_SUPER_ADMIN_PASSWORD;
    test.skip(!email || !password, "Provision staging Super Admin credentials in the staging GitHub Environment.");
    await page.goto("/admin/login");
    await page.getByLabel("البريد الإلكتروني").fill(email!);
    await page.getByLabel("كلمة المرور").fill(password!);
    await page.getByRole("button", { name: "تسجيل الدخول" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByText("نظرة عامة على الموقع")).toBeVisible();
    await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toBeVisible();
  });

  test("Content Manager is restricted from user administration", async ({ page }) => {
    const email = process.env.STAGING_CONTENT_MANAGER_EMAIL;
    const password = process.env.STAGING_CONTENT_MANAGER_PASSWORD;
    test.skip(!email || !password, "Provision staging Content Manager credentials in the staging GitHub Environment.");
    await page.goto("/admin/login");
    await page.getByLabel("البريد الإلكتروني").fill(email!);
    await page.getByLabel("كلمة المرور").fill(password!);
    await page.getByRole("button", { name: "تسجيل الدخول" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByText("صفحات الموقع", { exact: true })).toBeVisible();
    await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toHaveCount(0);
    const usersStatus = await page.evaluate(async () => (await fetch("/api/admin/users")).status);
    expect(usersStatus).toBe(403);
  });
  test("admin login page is served and exposes credential inputs", async ({ page }) => {
    const response = await page.goto("/admin/login");
    expect(response).not.toBeNull();
    expect(response!.status()).toBe(200);
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });
});
