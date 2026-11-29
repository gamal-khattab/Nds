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
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/sa\/ar\/about-us$/);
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

for (const route of localizedRoutes) {
  test(`${route.path} does not scroll sideways on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route.path);
    await expect(page.locator("form")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}

test("collection listing pages show published entries", async ({ page }) => {
  const response = await page.goto("/sa/en/services");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Services & Solutions" })).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E ERP service" })).toHaveAttribute("href", "/sa/en/services/erp");
});

test("legacy URLs outside the market routes are redirected", async ({ request }) => {
  for (const source of ["/old-company-page", "/?p=123"]) {
    const response = await request.get(source, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toMatch(/\/sa\/ar\/about-us$/);
  }
});

test("sitemap and robots are generated at runtime", async ({ request }) => {
  expect(await (await request.get("/sitemap.xml")).text()).toContain("<loc>http://127.0.0.1:3100/sa/ar</loc>");
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: http://127.0.0.1:3100/sitemap.xml");
});

test("gateway page links to every market and language", async ({ page }) => {
  await page.goto("/");
  for (const path of ["/sa/ar", "/sa/en", "/eg/ar", "/eg/en"]) {
    await expect(page.locator(`main a[href="${path}"]`)).toBeVisible();
  }
});

test("ERP demo switches modules and declares its data as fictional", async ({ page }) => {
  await page.goto("/sa/en");
  const demo = page.locator("#erp-demo");
  await expect(demo).toContainText("Static, fictional demo data");
  await expect(demo.getByRole("heading", { level: 3, name: "Finance" })).toBeVisible();
  await demo.getByRole("button", { name: "Inventory" }).click();
  await expect(demo.getByRole("heading", { level: 3, name: "Inventory" })).toBeVisible();
  await expect(demo.getByRole("button", { name: "Inventory" })).toHaveAttribute("aria-pressed", "true");
  await expect(demo).toContainText("215,300 SAR");
});

test("proposal request walks three steps and submits one inquiry", async ({ page }) => {
  let submitted: Record<string, unknown> = {};
  await page.route("**/api/contact", async (route) => {
    submitted = route.request().postDataJSON();
    await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ reference: 1 }) });
  });

  await page.goto("/eg/en/request-proposal");
  await expect(page.locator('link[hreflang="ar-SA"]')).toHaveAttribute("href", /\/sa\/ar\/request-proposal$/);
  await page.getByLabel("Solution").selectOption("ERP systems");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Sector").selectOption("Manufacturing");
  await page.getByLabel("Company size").selectOption("11–50");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Full name").fill("Test Visitor");
  await page.getByLabel("Email address").fill("visitor@example.test");
  await page.getByLabel("Project details").fill("We need help planning an ERP rollout.");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send request" }).click();

  await expect(page.getByRole("status")).toContainText("Your request has been received");
  expect(submitted).toMatchObject({ market: "eg", locale: "en", service_interest: "ERP systems", consent: true });
  expect(String(submitted.message)).toContain("Sector: Manufacturing");
});

test("published content shows its featured image with alt text", async ({ page }) => {
  await page.goto("/sa/en/services");
  await expect(page.getByRole("img", { name: "E2E cover" })).toHaveAttribute("src", "/e2e-cover.png");
});

test("an industry page renders only its filled sections and links to a proposal", async ({ page }) => {
  await page.goto("/sa/en/industries/e2e-factories");
  await expect(page.getByRole("heading", { name: "Sector challenges" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveText(["Stock gaps", "Late reports", "Receive order", "Ship order"]);
  await expect(page.getByRole("heading", { name: "Relevant systems and modules" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Request a proposal" })).toHaveAttribute("href", "/sa/en/request-proposal");
});

test("home page is interactive: globe, solution cards and sector tabs", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/sa/en");
  await expect(page.locator("canvas[data-ready]")).toBeVisible();

  const details = page.getByRole("button", { name: /Details/ }).first();
  await details.click();
  await expect(page.getByRole("button", { name: /Hide details/ })).toHaveAttribute("aria-expanded", "true");

  const tabs = page.getByRole("tablist", { name: "Industries" }).getByRole("tab");
  await expect(tabs).toHaveCount(10);
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel").getByRole("heading", { level: 3 })).toHaveText((await tabs.nth(1).innerText()).trim());
  await page.keyboard.press("ArrowDown");
  await expect(tabs.nth(2)).toBeFocused();
  expect(errors).toEqual([]);
});

test("home menu opens and closes on a narrow desktop window", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("/eg/ar");
  const menu = page.getByRole("button", { name: "القائمة" });
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("navigation", { name: "التنقل الرئيسي" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
});

test("phones get a bottom bar that follows the section and opens all sections", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sa/en");
  const bar = page.getByRole("navigation", { name: "Quick navigation" });
  await expect(bar).toBeInViewport();
  await expect(bar.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await bar.getByRole("link", { name: "Industries" }).click();
  await expect(bar.getByRole("link", { name: "Industries" })).toHaveAttribute("aria-current", "page");
  await bar.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog", { name: "All sections" });
  await expect(sheet.getByRole("link", { name: "ERP demo" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await bar.getByRole("link", { name: "Proposal" }).click();
  await expect(page).toHaveURL(/\/sa\/en\/request-proposal$/);
  await expect(bar.getByRole("link", { name: "Proposal" })).toHaveAttribute("aria-current", "page");
});

test("the bottom bar stays off wide screens and the admin", async ({ page }) => {
  await page.goto("/sa/en");
  await expect(page.getByRole("navigation", { name: "Quick navigation" })).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/login");
  await expect(page.locator("[data-mobile-nav]")).toHaveCount(0);
});

for (const path of ["/", "/sa/ar", "/eg/en/services", "/sa/ar/industries/e2e-factories", "/sa/ar/about-us", "/sa/ar/request-proposal"]) {
  test(`${path} fits a 360px phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
}

test("home content stays visible when reduced motion is requested", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/sa/ar");
  await expect(page.locator("#solutions article").first()).toHaveCSS("opacity", "1");
  await expect(page.locator("#sectors")).toBeVisible();
});

test("gateway keeps its dark stage and market links", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main")).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.getByRole("link", { name: "Egypt · English" })).toHaveAttribute("href", "/eg/en");
});

test("theme follows the system, can be switched and is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/sa/en");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("main")).toHaveCSS("background-color", "rgb(7, 20, 42)");
  const toggle = page.getByRole("button", { name: "Dark mode" });
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(page.locator("main")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.goto("/sa/en/request-proposal");
  await expect(html).toHaveAttribute("data-theme", "light");
});

test("home page carries each market's offices, compliance and FAQ without unapproved figures", async ({ page }) => {
  await page.goto("/eg/en");
  await expect(page.getByRole("heading", { name: "Built for Egyptian e-invoicing" })).toBeVisible();
  await expect(page.getByRole("link", { name: "+20 104 436 6008" })).toHaveAttribute("href", "tel:+201044366008");
  const question = page.getByText("Where are your offices?");
  await question.click();
  await expect(page.getByText("In Riyadh, Saudi Arabia", { exact: false })).toBeVisible();
  await expect(page.getByText("27+")).toHaveCount(0);
  await expect(page.getByText("Circles Law", { exact: false })).toHaveCount(0);
});
