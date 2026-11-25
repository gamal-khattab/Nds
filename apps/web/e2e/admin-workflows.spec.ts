import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ retries: 0, timeout: 20_000 });

async function authenticate(page: Page) {
  await page.context().addCookies([{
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
}

test("page editor saves Arabic and English fields together through the BFF", async ({ page }) => {
  const captured: { value: Record<string, any> | null } = { value: null };
  await page.route("**/api/admin/pages**", async (route) => {
    if (route.request().method() === "POST") {
      captured.value = route.request().postDataJSON();
      await route.fulfill({ json: { data: { id: 41, status: "draft" } } });
      return;
    }
    await route.fulfill({ json: { data: [], current_page: 1, per_page: 50, total: 0, last_page: 1 } });
  });

  await authenticate(page);
  await page.getByText("صفحات الموقع", { exact: true }).click();
  await page.getByPlaceholder("page-slug").fill("e2e-bilingual-page");
  await page.getByPlaceholder("أدخل عنوان الصفحة").fill("صفحة اختبار عربية");
  await page.getByPlaceholder("Write a clear summary...").fill("English summary for the test page");
  await page.getByPlaceholder("Enter page title").fill("English test page");
  await page.getByPlaceholder("اكتب وصفًا واضحًا...").fill("وصف صفحة الاختبار");
  await page.getByPlaceholder("اكتب محتوى الصفحة باللغة العربية...").fill("تفاصيل الصفحة العربية");
  await page.getByPlaceholder("Write the page content in English...").fill("English page details");
  await page.getByRole("button", { name: /حفظ كمسودة/ }).click();

  await expect(page.getByText(/تم حفظ المسودة بنجاح/)).toBeVisible();
  expect(captured.value).not.toBeNull();
  expect(captured.value?.slug).toBe("e2e-bilingual-page");
  expect(captured.value?.translations.ar.title).toBe("صفحة اختبار عربية");
  expect(captured.value?.translations.en.title).toBe("English test page");
  expect(captured.value?.translations.ar.summary).toBe("وصف صفحة الاختبار");
  expect(captured.value?.translations.en.summary).toBe("English summary for the test page");
  expect(captured.value?.translations.ar.body.content).toBe("تفاصيل الصفحة العربية");
  expect(captured.value?.translations.en.body.content).toBe("English page details");
});

test("content manager creates a bilingual service draft", async ({ page }) => {
  const captured: { value: Record<string, any> | null } = { value: null };
  await page.route("**/api/admin/content**", async (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      captured.value = request.postDataJSON();
      await route.fulfill({ json: { data: { id: 52, status: "draft" } } });
      return;
    }
    if (request.url().includes("/revisions")) {
      await route.fulfill({ json: { data: [] } });
      return;
    }
    await route.fulfill({ json: { data: [], current_page: 1, per_page: 50, total: 0, last_page: 1 } });
  });

  await authenticate(page);
  await page.getByText("الخدمات والحلول", { exact: true }).click();
  await page.getByRole("button", { name: /إضافة سجل/ }).click();
  await page.getByPlaceholder("content-slug").fill("e2e-service");
  const translations = page.locator(".content-translation-grid");
  await translations.locator('[dir="rtl"] input').fill("خدمة اختبار");
  await translations.locator('[dir="rtl"] textarea').nth(0).fill("وصف الخدمة بالعربية");
  await translations.locator('[dir="rtl"] textarea').nth(1).fill("تفاصيل الخدمة بالعربية");
  await translations.locator('[dir="ltr"] input').fill("Test service");
  await translations.locator('[dir="ltr"] textarea').nth(0).fill("Service description in English");
  await translations.locator('[dir="ltr"] textarea').nth(1).fill("Detailed service content");
  await page.getByRole("button", { name: "حفظ المسودة", exact: true }).click();

  await expect(page.getByText("تم حفظ المسودة وتسجيل إصدار جديد.")).toBeVisible();
  expect(captured.value?.kind).toBe("service");
  expect(captured.value?.translations.ar.title).toBe("خدمة اختبار");
  expect(captured.value?.translations.en.title).toBe("Test service");
  expect(captured.value?.translations.ar.body.content).toBe("تفاصيل الخدمة بالعربية");
  expect(captured.value?.translations.en.body.content).toBe("Detailed service content");
});

test("media library uploads a file with bilingual alternative text", async ({ page }) => {
  let uploaded = false;
  await page.route("**/api/admin/media**", async (route) => {
    if (route.request().method() === "POST") {
      uploaded = route.request().headers()["content-type"]?.includes("multipart/form-data") ?? false;
      await route.fulfill({ json: { data: { id: 7 } }, status: 201 });
      return;
    }
    await route.fulfill({ json: { data: [] } });
  });

  await authenticate(page);
  await page.getByText("مكتبة الوسائط", { exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "nds-test.png",
    mimeType: "image/png",
    buffer: Buffer.from("test-image-content")
  });
  await page.getByPlaceholder("وصف الصورة لقارئات الشاشة").fill("صورة اختبار");
  await page.getByPlaceholder("Describe the image").fill("Test image");
  await page.getByRole("button", { name: "رفع الملف", exact: true }).click();

  await expect(page.getByText("تم رفع الملف وحفظ بياناته بنجاح.")).toBeVisible();
  expect(uploaded).toBe(true);
});

test("SEO redirect manager creates a permanent redirect", async ({ page }) => {
  const captured: { value: Record<string, any> | null } = { value: null };
  await page.route("**/api/admin/redirects**", async (route) => {
    if (route.request().method() === "POST") {
      captured.value = route.request().postDataJSON();
      await route.fulfill({ json: { data: { id: 9, ...captured.value } }, status: 201 });
      return;
    }
    await route.fulfill({ json: { data: [] } });
  });

  await authenticate(page);
  await page.getByText("SEO والتحويلات", { exact: true }).click();
  await page.getByPlaceholder("/sa/ar/old-page").fill("/sa/ar/legacy-page");
  await page.getByPlaceholder("/sa/ar/new-page").fill("/sa/ar/current-page");
  await page.getByRole("button", { name: "حفظ قاعدة التحويل", exact: true }).click();

  await expect(page.getByText(/تم حفظ قاعدة التحويل/)).toBeVisible();
  expect(captured.value?.source_path).toBe("/sa/ar/legacy-page");
  expect(captured.value?.destination).toBe("/sa/ar/current-page");
  expect(captured.value?.status_code).toBe(301);
});

test("market settings persist the selected market and locale configuration", async ({ page }) => {
  const captured: { value: Record<string, any> | null } = { value: null };
  await page.route("**/api/admin/settings**", async (route) => {
    if (route.request().method() === "PUT") {
      captured.value = route.request().postDataJSON();
      await route.fulfill({ json: { data: captured.value } });
      return;
    }
    await route.fulfill({ json: { data: { settings: {} } } });
  });

  await authenticate(page);
  await page.getByText("الأسواق واللغات", { exact: true }).click();
  await page.getByLabel("السوق").selectOption("eg");
  const englishSettingsLoaded = page.waitForResponse((response) =>
    response.url().includes("/api/admin/settings?market=eg&locale=en") &&
    response.request().method() === "GET"
  );
  await page.getByLabel("لغة المحتوى").selectOption("en");
  await englishSettingsLoaded;
  await page.getByLabel("اسم العلامة التجارية").fill("NDS Technology Egypt");
  await page.getByLabel("البريد الإلكتروني").fill("hello@example.test");
  await page.getByRole("button", { name: "حفظ إعدادات السوق", exact: true }).click();

  await expect(page.getByText("تم حفظ إعدادات السوق واللغة بنجاح.")).toBeVisible();
  expect(captured.value?.market).toBe("eg");
  expect(captured.value?.locale).toBe("en");
  expect(captured.value?.settings.brand_name).toBe("NDS Technology Egypt");
  expect(captured.value?.settings.contact_email).toBe("hello@example.test");
});

test("activity log displays server-provided audit events", async ({ page }) => {
  await page.route("**/api/admin/activity**", async (route) => {
    await route.fulfill({ json: { data: [{
      id: 1,
      action: "pages.update",
      subject_type: "pages",
      subject_id: "41",
      description: "Updated the bilingual home page",
      metadata: { status_code: 200 },
      created_at: "2026-11-24T10:00:00Z",
      actor: { id: 1, name: "E2E Super Admin", email: "admin@example.test" }
    }] } });
  });

  await authenticate(page);
  await page.getByText("سجل النشاط", { exact: true }).click();
  await expect(page.getByText("Updated the bilingual home page")).toBeVisible();
  await expect(page.locator(".activity-module-table-wrap").getByText("E2E Super Admin")).toBeVisible();
});


test("revision restore BFF forwards page and content requests with the admin session", async ({ page }) => {
  await authenticate(page);

  const pageResponse = await page.request.post("/api/admin/pages/61/revisions/3/restore");
  expect(pageResponse.status()).toBe(201);
  const pagePayload = await pageResponse.json();
  expect(pagePayload.data.status).toBe("draft");
  expect(pagePayload.data.publish_slug).toBe("e2e-published-page");

  const contentResponse = await page.request.post("/api/admin/content/71/revisions/4/restore");
  expect(contentResponse.status()).toBe(201);
  const contentPayload = await contentResponse.json();
  expect(contentPayload.data.status).toBe("draft");
  expect(contentPayload.data.publish_slug).toBe("e2e-published-service");

  const invalidId = await page.request.post("/api/admin/pages/not-a-number/revisions/3/restore");
  expect(invalidId.status()).toBe(400);
});


test("publishing workflow submits, approves and publishes a page through the admin API", async ({ page }) => {
  let status = "draft";
  const record = () => ({
    id: 81,
    slug: "workflow-page",
    type: "page",
    status,
    market_scope: ["sa", "eg"],
    translations: [{ locale: "ar", title: "صفحة دورة النشر" }, { locale: "en", title: "Publishing workflow page" }]
  });

  await page.route("**/api/admin/pages**", async (route) => {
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
      await route.fulfill({ json: { data: record() } });
      return;
    }
    if (url.pathname.endsWith("/revisions")) {
      await route.fulfill({ json: { data: [{ id: 1, version: 1, status, snapshot: { title: "Publishing workflow page" }, created_at: "2026-11-25T10:00:00Z" }] } });
      return;
    }
    await route.fulfill({ json: { data: [record()], current_page: 1, per_page: 100, total: 1, last_page: 1 } });
  });

  await authenticate(page);
  await page.getByText("النشر والإصدارات", { exact: true }).click();
  await page.getByRole("button", { name: /صفحة دورة النشر/ }).click();

  await page.getByRole("button", { name: "إرسال للمراجعة" }).click();
  await expect(page.getByText("تم تنفيذ الإجراء بنجاح.")).toBeVisible();
  await page.getByRole("button", { name: "اعتماد المحتوى" }).click();
  await expect(page.getByRole("button", { name: "نشر الآن" })).toBeVisible();
  await page.getByRole("button", { name: "نشر الآن" }).click();

  await expect(page.locator(".publishing-detail-head").getByText("منشور")).toBeVisible();
  expect(status).toBe("published");
});

test("publishing workspace schedules an approved page with an ISO timestamp", async ({ page }) => {
  const captured: { value: Record<string, any> | undefined } = { value: undefined };
  const record = () => ({
    id: 82,
    slug: "scheduled-workflow-page",
    type: "page",
    status: "approved",
    market_scope: ["sa"],
    translations: [{ locale: "ar", title: "صفحة مجدولة" }, { locale: "en", title: "Scheduled page" }]
  });

  await page.route("**/api/admin/pages**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "POST" && url.pathname.endsWith("/schedule")) {
      captured.value = request.postDataJSON();
      await route.fulfill({ json: { data: { ...record(), status: "scheduled", published_at: captured.value?.publish_at } } });
      return;
    }
    if (url.pathname.endsWith("/revisions")) {
      await route.fulfill({ json: { data: [] } });
      return;
    }
    await route.fulfill({ json: { data: [record()], current_page: 1, per_page: 100, total: 1, last_page: 1 } });
  });

  await authenticate(page);
  await page.getByText("النشر والإصدارات", { exact: true }).click();
  await page.getByRole("button", { name: /صفحة مجدولة/ }).click();
  await page.locator('input[type="datetime-local"]').fill("2026-12-01T10:30");
  await page.getByRole("button", { name: "جدولة", exact: true }).click();

  await expect(page.locator(".publishing-detail-head span.status-scheduled")).toHaveText("مجدول");
  expect(captured.value).toBeDefined();
  expect(captured.value?.publish_at).toMatch(/2026-12-01T/);
});

test("publishing workspace loads a page and its immutable revision snapshot", async ({ page }) => {
  await page.route("**/api/admin/pages**", async (route) => {
    await route.fulfill({ json: { data: [{
      id: 61,
      slug: "e2e-published-page",
      type: "page",
      status: "published",
      market_scope: ["sa", "eg"],
      translations: [{ locale: "ar", title: "صفحة منشورة للاختبار" }, { locale: "en", title: "Published test page" }]
    }] } });
  });
  await page.route("**/api/admin/pages/61/revisions", async (route) => {
    await route.fulfill({ json: { data: [{
      id: 1,
      version: 1,
      status: "published",
      snapshot: { slug: "e2e-published-page", title: "Published test page" },
      created_at: "2026-11-24T10:00:00Z",
      created_by: 1
    }] } });
  });

  await authenticate(page);
  await page.getByText("النشر والإصدارات", { exact: true }).click();
  await page.getByRole("button", { name: /صفحة منشورة للاختبار/ }).click();
  await expect(page.getByText("الإصدار 1")).toBeVisible();
  await page.getByText("عرض بيانات النسخة").click();
  await expect(page.locator(".publishing-revisions pre")).toContainText("Published test page");
});
