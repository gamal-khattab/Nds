import { expect, test } from "@playwright/test";

test("login asks for a verification code and rejects a wrong one", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("البريد الإلكتروني").fill("admin@example.test");
  await page.getByLabel("كلمة المرور").fill("a-test-password");
  await page.getByRole("button", { name: /تسجيل الدخول/ }).click();

  const code = page.getByLabel("رمز التحقق أو رمز الاسترداد");
  await expect(code).toBeVisible();
  await code.fill("000000");
  await page.getByRole("button", { name: /تسجيل الدخول/ }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("رمز التحقق غير صحيح");

  await code.fill("123456");
  await page.getByRole("button", { name: /تسجيل الدخول/ }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test("an administrator can turn on two-step verification and sees recovery codes once", async ({ page, context }) => {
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
  await page.getByRole("button", { name: "أمان الحساب" }).click();
  await page.getByLabel("كلمة المرور الحالية").fill("a-test-password");
  await page.getByRole("button", { name: "بدء الإعداد" }).click();
  await expect(page.getByRole("img", { name: /رمز QR/ })).toBeVisible();
  await expect(page.getByText("E2ESECRET")).toBeVisible();
  await page.getByLabel("رمز التحقق").fill("123456");
  await page.getByRole("button", { name: "تأكيد التفعيل" }).click();
  await expect(page.getByText("aaaaaaaaaa-bbbbbbbbbb")).toBeVisible();
});
