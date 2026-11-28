import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, token = "e2e-super-admin-token") {
  await page.context().addCookies([{
    name: "nds_admin_session",
    value: token,
    domain: "127.0.0.1",
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax"
  }]);
  await page.goto("/admin");
  await expect(page.getByText("نظرة عامة على الموقع")).toBeVisible();
}

test("service content moves through review, approval and publication", async ({ page }) => {
  let status = "draft";
  const entry = () => ({
    id: 92,
    kind: "service",
    slug: "e2e-publishing-service",
    status,
    market_scope: ["sa", "eg"],
    translations: [
      { locale: "ar", title: "خدمة دورة النشر", summary: "وصف الخدمة", body: { content: "تفاصيل الخدمة" } },
      { locale: "en", title: "Publishing workflow service", summary: "Service summary", body: { content: "Service details" } }
    ]
  });

  await page.route("**/api/admin/content**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (request.method() === "POST") {
      const action = url.pathname.split("/").pop();
      const transitions: Record<string, string> = {
        "submit-review": "in_review",
        approve: "approved",
        publish: "published"
      };
      if (action && transitions[action]) status = transitions[action];
      await route.fulfill({ json: { data: entry() } });
      return;
    }

    if (url.pathname.endsWith("/revisions")) {
      await route.fulfill({ json: { data: [{ id: 1, version: 1, status, snapshot: entry(), created_at: "2026-11-26T08:00:00Z" }] } });
      return;
    }

    if (url.pathname.endsWith("/92")) {
      await route.fulfill({ json: { data: entry() } });
      return;
    }

    await route.fulfill({ json: { data: [entry()], current_page: 1, per_page: 50, total: 1, last_page: 1 } });
  });

  await signIn(page);
  await page.getByText("الخدمات والحلول", { exact: true }).click();
  await page.getByRole("button", { name: /خدمة دورة النشر/ }).click();

  await page.getByRole("button", { name: "إرسال للمراجعة" }).click();
  await expect(page.getByText("تم إرسال المحتوى للمراجعة.")).toBeVisible();

  await page.getByRole("button", { name: "اعتماد", exact: true }).click();
  await expect(page.getByText("تم اعتماد المحتوى.")).toBeVisible();

  await page.getByRole("button", { name: "نشر الآن" }).click();
  await expect(page.getByText("تم نشر المحتوى.")).toBeVisible();
  expect(status).toBe("published");
});

test("a restricted account only sees modules allowed by its permissions", async ({ page }) => {
  await signIn(page, "e2e-user-only-token");

  await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toBeVisible();
  await expect(page.getByText("صفحات الموقع", { exact: true })).toHaveCount(0);
  await expect(page.getByText("الخدمات والحلول", { exact: true })).toHaveCount(0);
  await expect(page.getByText("مكتبة الوسائط", { exact: true })).toHaveCount(0);
});


test("dashboard roles are enforced by the API, not only by hidden navigation", async ({ page }) => {
  const addSession = async (token: string) => {
    await page.context().clearCookies();
    await page.context().addCookies([{
      name: "nds_admin_session",
      value: token,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax"
    }]);
    await page.goto("/admin");
    await expect(page.getByText("نظرة عامة على الموقع")).toBeVisible();
  };

  await addSession("e2e-super-admin-token");
  expect((await page.request.get("/api/admin/pages")).status()).toBe(200);
  expect((await page.request.get("/api/admin/content")).status()).toBe(200);
  expect((await page.request.get("/api/admin/users")).status()).toBe(200);

  await addSession("e2e-content-manager-token");
  expect((await page.request.get("/api/admin/pages")).status()).toBe(200);
  expect((await page.request.get("/api/admin/content")).status()).toBe(200);
  expect((await page.request.get("/api/admin/users")).status()).toBe(403);

  await addSession("e2e-user-only-token");
  expect((await page.request.get("/api/admin/users")).status()).toBe(200);
  expect((await page.request.get("/api/admin/pages")).status()).toBe(403);
  expect((await page.request.get("/api/admin/content")).status()).toBe(403);
});

test("a featured image is picked from the library and saved with the draft", async ({ page }) => {
  let saved: Record<string, unknown> | null = null;

  await page.route("**/api/admin/media**", async (route) => {
    await route.fulfill({ json: { data: [{ id: 5, url: "/e2e-cover.png", original_name: "e2e-cover.png" }], last_page: 1 } });
  });
  await page.route("**/api/admin/content**", async (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      saved = request.postDataJSON();
      await route.fulfill({ status: 201, json: { data: { id: 93, status: "draft" } } });
      return;
    }
    await route.fulfill({ json: { data: [], current_page: 1, per_page: 50, total: 0, last_page: 1 } });
  });

  await signIn(page);
  await page.getByRole("button", { name: /الخدمات والحلول/ }).click();
  await page.locator(".content-slug input").fill("e2e-image-service");
  await page.getByRole("button", { name: "اختيار من مكتبة الوسائط" }).click();
  await page.getByTitle("e2e-cover.png").click();
  await page.getByLabel("What is included — one item per line").fill("Setup\nTraining");
  await expect(page.getByAltText("الصورة الرئيسية المختارة")).toBeVisible();
  await page.getByRole("button", { name: "حفظ المسودة" }).click();

  await expect.poll(() => saved?.featured_media_id).toBe(5);
  expect(saved).toMatchObject({ translations: { en: { body: { features: "Setup\nTraining" } } } });
});
