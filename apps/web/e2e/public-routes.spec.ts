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
  });
}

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
