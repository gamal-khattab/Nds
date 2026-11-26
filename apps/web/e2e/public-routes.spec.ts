import { expect, test } from "@playwright/test";

const localizedRoutes = [
  { path: "/sa/ar", locale: "ar", direction: "rtl" },
  { path: "/sa/en", locale: "en", direction: "ltr" },
  { path: "/eg/ar", locale: "ar", direction: "rtl" },
  { path: "/eg/en", locale: "en", direction: "ltr" }
];

for (const route of localizedRoutes) {
  test(`renders ${route.path} with its requested language and direction`, async ({ page }) => {
    await page.goto(route.path);
    const main = page.locator("main");
    await expect(main).toHaveAttribute("lang", route.locale);
    await expect(main).toHaveAttribute("dir", route.direction);
    await expect(main).toBeVisible();
    const marketName = route.path.startsWith("/sa/") ? "NDS Saudi" : "NDS Egypt";
    const otherMarketName = route.path.startsWith("/sa/") ? "NDS Egypt" : "NDS Saudi";
    const expectedTitle = route.locale === "ar"
      ? (route.path.startsWith("/sa/") ? "حلولنا في السعودية" : "حلولنا في مصر")
      : (route.path.startsWith("/sa/") ? "Our solutions in Saudi Arabia" : "Our solutions in Egypt");
    await expect(main.getByRole("heading", { level: 1, name: expectedTitle })).toBeVisible();
    await expect(main.locator("header a").first()).toContainText(marketName);
    await expect(main).not.toContainText(otherMarketName);
    await expect(main).not.toContainText(route.locale === "ar" ? "Our solutions" : "حلولنا في");
  });
}


test("published CMS page resolves its slug and localized SEO metadata", async ({ page }) => {
  const response = await page.goto("/sa/ar/about-us");
  expect(response?.status()).toBe(200);
  await expect(page.locator("main")).toHaveAttribute("lang", "ar");
  await expect(page.locator("main")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1, name: "من نحن — صفحة اختبار" })).toBeVisible();
  await expect(page.getByText("محتوى الصفحة المخصص من نظام إدارة المحتوى.")).toBeVisible();
  await expect(page).toHaveTitle("من نحن | NDS Technology");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "/sa/ar/about-us");
});

test("unknown market routes return a not-found page", async ({ page }) => {
  const response = await page.goto("/xx/ar");
  expect(response?.status()).toBe(404);
});

test("admin workspace redirects unauthenticated visitors to login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "مرحبًا بعودتك" })).toBeVisible();
});

test("login form exposes the expected credential controls", async ({ page }) => {
  await page.goto("/admin/login");
  await expect(page.getByLabel("البريد الإلكتروني")).toHaveAttribute("type", "email");
  await expect(page.getByLabel("كلمة المرور")).toHaveAttribute("type", "password");
  await expect(page.getByRole("button", { name: /تسجيل الدخول/ })).toBeVisible();
});

test("authenticated administrator can open the dashboard and page editor", async ({ page, context }) => {
  await context.addCookies([{
    name: "nds_admin_session",
    value: "e2e-super-admin-token",
    domain: "127.0.0.1",
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax"
  }]);
  await page.goto("/admin");
  await expect(page.getByText("نظرة عامة على الموقع")).toBeVisible();
  await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toBeVisible();
  await page.getByText("صفحات الموقع", { exact: true }).click();
  await expect(page.getByRole("button", { name: /حفظ كمسودة/ })).toBeVisible();
});

test("dashboard navigation respects the server-provided permission set", async ({ page, context }) => {
  await context.addCookies([{
    name: "nds_admin_session",
    value: "e2e-content-manager-token",
    domain: "127.0.0.1",
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax"
  }]);
  await page.goto("/admin");
  await expect(page.getByText("نظرة عامة على الموقع")).toBeVisible();
  await expect(page.getByText("صفحات الموقع", { exact: true })).toBeVisible();
  await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toHaveCount(0);
});

test("admin BFF rejects requests without a session cookie", async ({ request }) => {
  const response = await request.get("/api/admin/pages");
  expect(response.status()).toBe(401);
});


test("public routes include baseline browser security headers", async ({ page }) => {
  const response = await page.goto("/sa/en");
  const headers = response?.headers() ?? {};
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
});


test("users-only administrator can enter the dashboard without unrelated module permissions", async ({ page, context }) => {
  await context.addCookies([{
    name: "nds_admin_session",
    value: "e2e-user-only-token",
    domain: "127.0.0.1",
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax"
  }]);
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(200);
  await expect(page.getByText("نظرة عامة على الموقع")).toBeVisible();
  await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toBeVisible();
  await expect(page.getByText("صفحات الموقع", { exact: true })).toHaveCount(0);
});
