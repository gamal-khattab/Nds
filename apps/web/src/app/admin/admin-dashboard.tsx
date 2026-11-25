"use client";

import { useEffect, useMemo, useState } from "react";
import LeadsModule from "./leads-module";
import ContentModule from "./content-module";
import MediaModule from "./media-module";
import UsersModule from "./users-module";
import NavigationModule from "./navigation-module";
import RedirectsModule from "./redirects-module";
import MarketSettingsModule from "./market-settings-module";
import ActivityModule from "./activity-module";
import PublishingModule from "./publishing-module";

type PageListItem = { id: number; slug: string; type: string; status: string; market_scope: string[]; translations: Array<{ locale: string; title: string; summary?: string; body?: Record<string, unknown> | null; seo_title?: string | null; seo_description?: string | null }> };

type SectionKey = "overview" | "pages" | "navigation" | "services" | "industries" | "projects" | "news" | "media" | "leads" | "seo" | "markets" | "users" | "publishing" | "activity" | "settings";

const navigation: { key: SectionKey; label: string; icon: string; group: string }[] = [
  { key: "overview", label: "نظرة عامة", icon: "◫", group: "مساحة العمل" },
  { key: "pages", label: "صفحات الموقع", icon: "▤", group: "إدارة المحتوى" },
  { key: "navigation", label: "القوائم والتذييل", icon: "☷", group: "إدارة المحتوى" },
  { key: "services", label: "الخدمات والحلول", icon: "◇", group: "إدارة المحتوى" },
  { key: "industries", label: "القطاعات", icon: "▦", group: "إدارة المحتوى" },
  { key: "projects", label: "المشروعات ودراسات الحالة", icon: "▧", group: "إدارة المحتوى" },
  { key: "news", label: "الأخبار والمقالات", icon: "▥", group: "إدارة المحتوى" },
  { key: "media", label: "مكتبة الوسائط", icon: "▧", group: "إدارة المحتوى" },
  { key: "leads", label: "النماذج والعملاء المحتملون", icon: "◎", group: "التسويق والنمو" },
  { key: "seo", label: "SEO والتحويلات", icon: "⌕", group: "التسويق والنمو" },
  { key: "markets", label: "الأسواق واللغات", icon: "◎", group: "إعدادات النظام" },
  { key: "users", label: "المستخدمون والصلاحيات", icon: "♙", group: "إعدادات النظام" },
  { key: "publishing", label: "النشر والإصدارات", icon: "◷", group: "إعدادات النظام" },
  { key: "activity", label: "سجل النشاط", icon: "≋", group: "إعدادات النظام" },
  { key: "settings", label: "إعدادات النظام", icon: "⚙", group: "إعدادات النظام" }
];

const sectionDescriptions: Record<SectionKey, string> = {
  overview: "تابع أداء الموقع والمحتوى والنشر من مساحة عمل واحدة.",
  pages: "أنشئ صفحات الموقع وحرّر المحتوى العربي والإنجليزي في شاشة واحدة.",
  navigation: "تحكم في روابط الهيدر والقوائم والتذييل وعبارات الدعوة للإجراء.",
  services: "أدر الخدمات والحلول والمنتجات الرقمية المعروضة على الموقع.",
  industries: "نظّم القطاعات والصناعات التي تخدمها NDS Technology.",
  projects: "اعرض المشروعات ودراسات الحالة والنتائج المعتمدة.",
  news: "أدر الأخبار والمقالات والإعلانات والتصنيفات.",
  media: "نظّم الصور والملفات والبيانات البديلة وحقوق الاستخدام.",
  leads: "راجع رسائل التواصل وطلبات الخدمات والعملاء المحتملون.",
  seo: "تحكم في بيانات محركات البحث والروابط والتحويلات.",
  markets: "أدر إعدادات السعودية ومصر واللغات المتاحة لكل سوق.",
  users: "أدر حسابات الفريق والأدوار ونطاقات الوصول.",
  publishing: "تابع دورة المراجعة والنشر والمواعيد والإصدارات السابقة.",
  activity: "راجع سجل الإجراءات والتعديلات التي تمت على الموقع.",
  settings: "إعدادات الهوية والتكاملات والإشعارات وسلوك المنصة."
};

export default function AdminDashboard({ userName, permissions }: { userName: string; permissions: string[] }) {
  const [active, setActive] = useState<SectionKey>("overview");
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [slug, setSlug] = useState("home");
  const [marketScope, setMarketScope] = useState<Array<"sa" | "eg">>(["sa", "eg"]);
  const [pageType, setPageType] = useState("landing");
  const [savedPageId, setSavedPageId] = useState<number | null>(null);
  const [pageStatus, setPageStatus] = useState("draft");
  const [scheduleAt, setScheduleAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [pagesList, setPagesList] = useState<PageListItem[]>([]);
  const [pagesLoading, setPagesLoading] = useState(false);
  const [pagesError, setPagesError] = useState("");
  const [arabicTitle, setArabicTitle] = useState("حلول رقمية تصنع أثرًا");
  const [englishTitle, setEnglishTitle] = useState("Digital solutions that make an impact");
  const [arabicSummary, setArabicSummary] = useState("نساعد المؤسسات الطموحة على تطوير أعمالها من خلال التكنولوجيا والتحول الرقمي.");
  const [englishSummary, setEnglishSummary] = useState("We help ambitious organizations move forward through technology and digital transformation.");
  const [arabicSeoTitle, setArabicSeoTitle] = useState("");
  const [englishSeoTitle, setEnglishSeoTitle] = useState("");
  const [arabicSeoDescription, setArabicSeoDescription] = useState("");
  const [englishSeoDescription, setEnglishSeoDescription] = useState("");
  const [arabicBody, setArabicBody] = useState<Record<string, unknown>>({});
  const [englishBody, setEnglishBody] = useState<Record<string, unknown>>({});
  const [arabicBodyContent, setArabicBodyContent] = useState("");
  const [englishBodyContent, setEnglishBodyContent] = useState("");
  const [previewLocale, setPreviewLocale] = useState<"ar" | "en">("ar");
  const [notice, setNotice] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const filteredNavigation = useMemo(
    () => navigation.filter((item) => {
      const requiredPermission = item.key === "overview" ? null : item.key === "leads" ? "leads.view" : item.key === "media" ? "media.view" : item.key === "users" ? "users.view" : item.key === "seo" ? "seo.view" : item.key === "markets" || item.key === "settings" ? "settings.view" : item.key === "activity" ? "activity.view" : ["services", "industries", "projects", "news"].includes(item.key) ? "content.view" : "pages.view";
      return (!requiredPermission || permissions.includes(requiredPermission)) && item.label.includes(search.trim());
    }),
    [search, permissions]
  );

  const activeLabel = navigation.find((item) => item.key === active)?.label ?? "نظرة عامة";

  useEffect(() => {
    if (active === "pages") void refreshPages();
  }, [active]);

  async function refreshPages() {
    setPagesLoading(true);
    setPagesError("");
    try {
      const response = await fetch("/api/admin/pages?per_page=50");
      const payload = await response.json();
      if (!response.ok) {
        setPagesError(payload.message ?? "تعذر تحميل قائمة الصفحات.");
        return;
      }
      setPagesList(Array.isArray(payload.data) ? payload.data : []);
    } catch {
      setPagesError("تعذر الاتصال بخدمة الصفحات.");
    } finally {
      setPagesLoading(false);
    }
  }

  async function loadPage(id: number) {
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${id}`);
      const payload = await response.json();
      if (!response.ok) {
        setNotice(payload.message ?? "تعذر تحميل الصفحة.");
        return;
      }
      const record = payload.data as PageListItem;
      const arabic = record.translations.find((item) => item.locale === "ar");
      const english = record.translations.find((item) => item.locale === "en");
      setSavedPageId(record.id);
      setSlug(record.slug);
      setPageType(record.type);
      setMarketScope(record.market_scope as Array<"sa" | "eg">);
      setPageStatus(record.status);
      setArabicTitle(arabic?.title ?? "");
      setArabicSummary(arabic?.summary ?? "");
      setEnglishTitle(english?.title ?? "");
      setEnglishSummary(english?.summary ?? "");
      setArabicSeoTitle(arabic?.seo_title ?? "");
      setEnglishSeoTitle(english?.seo_title ?? "");
      setArabicSeoDescription(arabic?.seo_description ?? "");
      setEnglishSeoDescription(english?.seo_description ?? "");
      setArabicBody(arabic?.body ?? {});
      setEnglishBody(english?.body ?? {});
      setArabicBodyContent(typeof arabic?.body?.content === "string" ? arabic.body.content : "");
      setEnglishBodyContent(typeof english?.body?.content === "string" ? english.body.content : "");
    } catch {
      setNotice("تعذر الاتصال بخدمة تحميل الصفحة.");
    }
  }

  function startNewPage() {
    setSavedPageId(null);
    setPageStatus("draft");
    setSlug("new-page");
    setPageType("landing");
    setMarketScope(["sa", "eg"]);
    setScheduleAt("");
    setArabicTitle("");
    setEnglishTitle("");
    setArabicSummary("");
    setEnglishSummary("");
    setArabicSeoTitle("");
    setEnglishSeoTitle("");
    setArabicSeoDescription("");
    setEnglishSeoDescription("");
    setArabicBody({});
    setEnglishBody({});
    setArabicBodyContent("");
    setEnglishBodyContent("");
    setNotice("");
  }

  function selectSection(key: SectionKey) {
    const requiredPermission = key === "overview" ? null : key === "leads" ? "leads.view" : key === "media" ? "media.view" : key === "users" ? "users.view" : key === "seo" ? "seo.view" : key === "markets" || key === "settings" ? "settings.view" : key === "activity" ? "activity.view" : ["services", "industries", "projects", "news"].includes(key) ? "content.view" : "pages.view";
    if (requiredPermission && !permissions.includes(requiredPermission)) return;
    setActive(key);
    setMenuOpen(false);
    setNotice("");
    setShowPreview(false);
  }

  async function saveDraft() {
    if (!slug.trim() || marketScope.length === 0) {
      setNotice("أدخل رابط الصفحة وحدد سوقًا واحدًا على الأقل.");
      return;
    }

    setSaving(true);
    setNotice("");
    const payload = {
      slug: slug.trim(),
      type: pageType,
      market_scope: marketScope,
      translations: {
        ar: { title: arabicTitle, summary: arabicSummary, seo_title: arabicSeoTitle, seo_description: arabicSeoDescription, body: { ...arabicBody, content: arabicBodyContent, hero: { ...((arabicBody.hero ?? {}) as Record<string, unknown>), eyebrow: "NDS TECHNOLOGY" } } },
        en: { title: englishTitle, summary: englishSummary, seo_title: englishSeoTitle, seo_description: englishSeoDescription, body: { ...englishBody, content: englishBodyContent, hero: { ...((englishBody.hero ?? {}) as Record<string, unknown>), eyebrow: "NDS TECHNOLOGY" } } }
      }
    };

    try {
      const response = await fetch(savedPageId ? `/api/admin/pages/${savedPageId}` : "/api/admin/pages", {
        method: savedPageId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) {
        const validationMessage = result.errors
          ? Object.values(result.errors as Record<string, string[]>).flat().join(" · ")
          : result.message;
        setNotice(validationMessage || "تعذر حفظ المسودة. تحقق من الصلاحيات والبيانات.");
        return;
      }
      setSavedPageId(result.data.id);
      setPageStatus(result.data.status);
      setNotice(`تم حفظ المسودة بنجاح. رقم الصفحة: ${result.data.id} · تم تسجيل إصدار جديد.`);
      await refreshPages();
    } catch {
      setNotice("تعذر الاتصال بخدمة الحفظ. حاول مرة أخرى.");
    } finally {
      setSaving(false);
    }
  }

  async function schedulePage() {
    if (!savedPageId || !scheduleAt) {
      setNotice("حدد تاريخ ووقت النشر أولًا.");
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${savedPageId}/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ publish_at: new Date(scheduleAt).toISOString() })
      });
      const result = await response.json();
      if (!response.ok) {
        const detail = result.errors ? Object.values(result.errors as Record<string, string[]>).flat().join(" · ") : result.message;
        throw new Error(detail ?? "تعذر جدولة النشر.");
      }
      setPageStatus("scheduled");
      setNotice("تمت جدولة الصفحة. سيظل المحتوى المنشور الحالي ظاهرًا حتى الموعد المحدد.");
      await refreshPages();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر جدولة النشر.");
    } finally {
      setSaving(false);
    }
  }

  async function createDraftFromPublished() {
    if (!savedPageId) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${savedPageId}/create-draft`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        setNotice(result.message ?? "تعذر إنشاء نسخة مسودة.");
        return;
      }
      const record = result.data as PageListItem;
      const arabic = record.translations.find((item) => item.locale === "ar");
      const english = record.translations.find((item) => item.locale === "en");
      setSavedPageId(record.id);
      setSlug(record.slug);
      setPageType(record.type);
      setMarketScope(record.market_scope as Array<"sa" | "eg">);
      setPageStatus(record.status);
      setArabicTitle(arabic?.title ?? "");
      setArabicSummary(arabic?.summary ?? "");
      setEnglishTitle(english?.title ?? "");
      setEnglishSummary(english?.summary ?? "");
      setArabicSeoTitle(arabic?.seo_title ?? "");
      setEnglishSeoTitle(english?.seo_title ?? "");
      setArabicSeoDescription(arabic?.seo_description ?? "");
      setEnglishSeoDescription(english?.seo_description ?? "");
      setArabicBody(arabic?.body ?? {});
      setEnglishBody(english?.body ?? {});
      setNotice("تم إنشاء نسخة مسودة مستقلة. المحتوى المنشور الحالي لم يتغير.");
      await refreshPages();
    } catch {
      setNotice("تعذر الاتصال بخدمة إنشاء المسودة.");
    } finally {
      setSaving(false);
    }
  }

  async function runWorkflowAction(action: "submit-review" | "approve" | "publish") {
    if (!savedPageId) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${savedPageId}/${action}`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        const validationMessage = result.errors
          ? Object.values(result.errors as Record<string, string[]>).flat().join(" · ")
          : result.message;
        setNotice(validationMessage || "تعذر تنفيذ خطوة سير العمل.");
        return;
      }
      setPageStatus(result.data.status);
      const labels = {
        "submit-review": "تم إرسال المسودة للمراجعة.",
        approve: "تم اعتماد الصفحة.",
        publish: "تم نشر الصفحة بنجاح."
      };
      setNotice(labels[action]);
      await refreshPages();
    } catch {
      setNotice("تعذر الاتصال بخدمة النشر.");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.assign("/admin/login");
    }
  }

  const groups = ["مساحة العمل", "إدارة المحتوى", "التسويق والنمو", "إعدادات النظام"];

  return (
    <main className="admin-shell" dir="rtl">
      <aside className={`admin-sidebar ${menuOpen ? "is-open" : ""}`}>
        <div className="admin-brand">
          <div className="brand-mark">N<span>.</span></div>
          <div><strong>NDS TECHNOLOGY</strong><small>CONTROL CENTER</small></div>
          <button className="sidebar-close" onClick={() => setMenuOpen(false)} aria-label="إغلاق القائمة">×</button>
        </div>
        <div className="workspace-switcher">
          <div className="workspace-avatar">N</div>
          <div><strong>الموقع الرئيسي</strong><small>Saudi Arabia · Egypt</small></div>
          <span className="switch-chevron">⌄</span>
        </div>
        <div className="sidebar-search">
          <span>⌕</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث في لوحة التحكم" aria-label="ابحث في القائمة" />
          <kbd>⌘ K</kbd>
        </div>
        <nav className="admin-nav" aria-label="القائمة الرئيسية">
          {groups.map((group) => {
            const items = filteredNavigation.filter((item) => item.group === group);
            if (!items.length) return null;
            return <div className="nav-group" key={group}>
              <p className="nav-group-title">{group}</p>
              {items.map((item) => <button key={item.key} className={`nav-item ${active === item.key ? "active" : ""}`} onClick={() => selectSection(item.key)}>
                <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
                {item.key === "leads" && <i className="nav-count">8</i>}
              </button>)}
            </div>;
          })}
          {filteredNavigation.length === 0 && <p className="no-results">لا توجد نتائج مطابقة.</p>}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><span className="help-icon">✦</span><strong>هل تحتاج إلى مساعدة؟</strong><p>دليل الاستخدام ومركز الدعم.</p><button onClick={() => setNotice("سيتم ربط مركز المساعدة في مرحلة التكامل.")}>فتح مركز المساعدة <span>←</span></button></div>
          <div className="admin-profile"><div className="profile-avatar">ND</div><div><strong>{userName}</strong><small>Authorized account</small></div></div>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-start">
            <button className="mobile-menu" onClick={() => setMenuOpen(true)} aria-label="فتح القائمة">☰</button>
            <div className="breadcrumb">NDS <span>/</span> لوحة التحكم <span>/</span> <strong>{activeLabel}</strong></div>
          </div>
          <div className="topbar-actions">
            <div className="environment-pill"><i /> جلسة موثقة</div>
            <button className="icon-button" aria-label="الإشعارات" onClick={() => setNotice("لا توجد إشعارات جديدة في العرض التجريبي.")}>♧<i className="notification-dot" /></button>
            <button className="icon-button" aria-label="فتح الموقع" onClick={() => window.open("/", "_blank", "noopener,noreferrer")}>↗</button>
            <div className="topbar-divider" />
            <div className="topbar-user"><div className="profile-avatar small">ND</div><span>{userName}</span><button className="logout-button" onClick={signOut}>تسجيل الخروج</button></div>
          </div>
        </header>

        <div className="admin-content">
          <div className="page-heading">
            <div><div className="eyebrow-admin">NDS WEBSITE MANAGEMENT <span>•</span> CONTROL CENTER</div><h1>{activeLabel}</h1><p>{sectionDescriptions[active]}</p></div>
            <div className="heading-actions"><button className="outline-button" onClick={() => window.open("/", "_blank", "noopener,noreferrer")}>↗ <span>معاينة الموقع</span></button><button className="gold-button" onClick={() => selectSection("pages")}>＋ <span>إنشاء محتوى جديد</span></button></div>
          </div>

          {notice && <div className="notice-banner" role="status"><span>ⓘ</span>{notice}<button onClick={() => setNotice("")} aria-label="إغلاق">×</button></div>}

          {active === "overview" ? <Overview onNavigate={selectSection} /> : active === "pages" ? (
            <>
            <div className="pages-library-card">
              <div className="pages-library-header">
                <div><h2>مكتبة صفحات الموقع</h2><p>اختر صفحة موجودة لتحريرها أو أنشئ صفحة جديدة.</p></div>
                <button className="gold-button" onClick={startNewPage}>＋ إنشاء صفحة</button>
              </div>
              {pagesLoading ? <p className="pages-empty">جارٍ تحميل الصفحات...</p> : pagesError ? <p className="pages-empty error">{pagesError}</p> : pagesList.length === 0 ? <p className="pages-empty">لا توجد صفحات بعد. ابدأ بإنشاء أول صفحة.</p> : (
                <div className="pages-list">
                  {pagesList.map((page) => (
                    <button key={page.id} className={`page-list-row ${savedPageId === page.id ? "selected" : ""}`} onClick={() => loadPage(page.id)}>
                      <span className="page-list-main"><strong>{page.translations.find((item) => item.locale === "ar")?.title ?? page.slug}</strong><small dir="ltr">{page.slug} · {page.market_scope.join(" / ")}</small></span>
                      <span className={`page-list-status status-${page.status}`}>{({ draft: "مسودة", in_review: "قيد المراجعة", approved: "معتمد", scheduled: "مجدول", published: "منشور", archived: "مؤرشف" } as Record<string, string>)[page.status] ?? page.status}</span>
                      <span className="page-list-open">فتح ←</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="editor-layout">
              <div className="editor-main-card">
                <div className="card-heading"><div><span className="step-tag">CONTENT EDITOR</span><h2>محرر المحتوى ثنائي اللغة</h2><p>أدخل الترجمتين العربية والإنجليزية بالتوازي دون التنقل بين تبويبات.</p></div><span className="draft-status"><i /> {({ draft: "مسودة", in_review: "قيد المراجعة", approved: "معتمد", scheduled: "مجدول", published: "منشور", archived: "مؤرشف" } as Record<string, string>)[pageStatus] ?? pageStatus}</span></div>
                <div className="editor-toolbar"><div className="field-label">محتوى الصفحة <span className="required">*</span></div><label className="slug-field">رابط الصفحة<input value={slug} onChange={(event) => setSlug(event.target.value)} dir="ltr" placeholder="page-slug" /></label><div className="toolbar-meta">{savedPageId ? `مسودة محفوظة #${savedPageId}` : "لم يتم الحفظ بعد"}</div></div>
                <div className="translation-grid">
                  <TranslationPanel locale="ar" title="العربية" subtitle="Arabic content" direction="rtl" valueTitle={arabicTitle} valueSummary={arabicSummary} onTitle={setArabicTitle} onSummary={setArabicSummary} />
                  <TranslationPanel locale="en" title="English" subtitle="English content" direction="ltr" valueTitle={englishTitle} valueSummary={englishSummary} onTitle={setEnglishTitle} onSummary={setEnglishSummary} />
                </div>
                <div className="editor-section">
                  <div className="section-title-row"><div><h3>المحتوى التفصيلي</h3><p>أدخل محتوى الصفحة بالعربية والإنجليزية في نفس الشاشة.</p></div><span className="optional-label">PAGE BODY</span></div>
                  <div className="translation-grid compact">
                    <div className="seo-field" dir="rtl"><label>المحتوى — العربية</label><textarea rows={7} value={arabicBodyContent} onChange={(event) => setArabicBodyContent(event.target.value)} placeholder="اكتب محتوى الصفحة باللغة العربية..." /></div>
                    <div className="seo-field" dir="ltr"><label>Page content — English</label><textarea rows={7} value={englishBodyContent} onChange={(event) => setEnglishBodyContent(event.target.value)} placeholder="Write the page content in English..." /></div>
                  </div>
                </div>
                <div className="editor-section">
                  <div className="section-title-row"><div><h3>إعدادات الصفحة</h3><p>بيانات مستقلة لكل لغة لتحسين تجربة المستخدم ونتائج البحث.</p></div><span className="optional-label">SEO & METADATA</span></div>
                  <div className="translation-grid compact">
                    <div className="seo-field" dir="rtl"><label>عنوان SEO — العربية</label><input value={arabicSeoTitle} onChange={(event) => setArabicSeoTitle(event.target.value)} placeholder="عنوان SEO باللغة العربية" /><small>يظهر في نتائج البحث والمتصفح.</small></div>
                    <div className="seo-field" dir="ltr"><label>SEO title — English</label><input value={englishSeoTitle} onChange={(event) => setEnglishSeoTitle(event.target.value)} placeholder="SEO title in English" /><small>Displayed in search results and browser tabs.</small></div>
                    <div className="seo-field" dir="rtl"><label>وصف SEO — العربية</label><textarea value={arabicSeoDescription} onChange={(event) => setArabicSeoDescription(event.target.value)} rows={2} placeholder="وصف نتائج البحث باللغة العربية" /></div>
                    <div className="seo-field" dir="ltr"><label>SEO description — English</label><textarea value={englishSeoDescription} onChange={(event) => setEnglishSeoDescription(event.target.value)} rows={2} placeholder="Search description in English" /></div>
                  </div>
                </div>
                <div className="editor-footer"><div className="save-hint"><span>ⓘ</span> يتم حفظ المسودة عبر API وتسجيل إصدار في قاعدة البيانات.</div><div className="footer-actions"><button className="text-button" onClick={() => { setShowPreview(true); setPreviewLocale("ar"); }}>معاينة المحتوى</button>{savedPageId && pageStatus === "published" && permissions.includes("pages.create") && <button className="outline-button" onClick={createDraftFromPublished} disabled={saving}>إنشاء نسخة مسودة</button>}<button className="gold-button" onClick={saveDraft} disabled={saving || marketScope.length === 0 || pageStatus !== "draft"}>{saving ? "جارٍ الحفظ..." : "حفظ كمسودة"} <span>→</span></button>{savedPageId && pageStatus === "draft" && permissions.includes("pages.submit_review") && <button className="outline-button" onClick={() => runWorkflowAction("submit-review")} disabled={saving}>إرسال للمراجعة</button>}{savedPageId && pageStatus === "in_review" && permissions.includes("pages.approve") && <button className="outline-button" onClick={() => runWorkflowAction("approve")} disabled={saving}>اعتماد الصفحة</button>}{savedPageId && pageStatus === "approved" && permissions.includes("pages.publish") && <><button className="outline-button" onClick={() => runWorkflowAction("publish")} disabled={saving}>نشر الصفحة الآن</button><input className="schedule-datetime" type="datetime-local" value={scheduleAt} onChange={(event) => setScheduleAt(event.target.value)} aria-label="موعد النشر المجدول" /><button className="outline-button" onClick={schedulePage} disabled={saving || !scheduleAt}>جدولة النشر</button></>}</div></div>
              </div>
              <aside className="editor-aside">
                <div className="side-card"><div className="side-card-title"><h3>حالة الترجمة</h3><span className="live-dot">● LIVE</span></div><TranslationStatus locale="ar" title={arabicTitle} summary={arabicSummary} /><TranslationStatus locale="en" title={englishTitle} summary={englishSummary} /><div className="translation-note">يتم تقييم اكتمال كل لغة بشكل مستقل. لن يتم نشر ترجمة ناقصة عند تفعيل قواعد النشر.</div></div>
                <div className="side-card"><h3>نطاق النشر</h3><label className="check-row"><input type="checkbox" checked={marketScope.includes("sa")} onChange={(event) => setMarketScope((current) => event.target.checked ? [...current, "sa"] : current.filter((market) => market !== "sa"))} /> <span><strong>السعودية</strong><small>Saudi Arabia</small></span></label><label className="check-row"><input type="checkbox" checked={marketScope.includes("eg")} onChange={(event) => setMarketScope((current) => event.target.checked ? [...current, "eg"] : current.filter((market) => market !== "eg"))} /> <span><strong>مصر</strong><small>Egypt</small></span></label><div className="side-divider" /><div className="field-label">نوع الصفحة</div><select value={pageType} onChange={(event) => setPageType(event.target.value)}><option value="landing">صفحة هبوط</option><option value="page">صفحة قياسية</option><option value="about">من نحن</option></select></div>
                <div className="side-card"><h3>سير العمل</h3><div className="workflow-step current"><i>1</i><span><strong>مسودة</strong><small>التحرير متاح</small></span><b>الحالة الحالية</b></div><div className="workflow-step"><i>2</i><span><strong>قيد المراجعة</strong><small>بانتظار الإرسال</small></span></div><div className="workflow-step"><i>3</i><span><strong>معتمد</strong><small>موافقة المراجع</small></span></div><div className="workflow-step"><i>4</i><span><strong>منشور</strong><small>متاح للزوار</small></span></div></div>
              </aside>
            </div>
            </>
          ) : active === "leads" ? <LeadsModule canManage={permissions.includes("leads.manage")} /> : active === "services" ? <ContentModule kind="service" label={activeLabel} permissions={permissions} /> : active === "industries" ? <ContentModule kind="industry" label={activeLabel} permissions={permissions} /> : active === "projects" ? <ContentModule kind="project" label={activeLabel} permissions={permissions} /> : active === "news" ? <ContentModule kind="article" label={activeLabel} permissions={permissions} /> : active === "media" ? <MediaModule permissions={permissions} /> : active === "users" ? <UsersModule permissions={permissions} /> : active === "navigation" ? <NavigationModule permissions={permissions} /> : active === "seo" ? <RedirectsModule permissions={permissions} /> : active === "markets" || active === "settings" ? <MarketSettingsModule permissions={permissions} /> : active === "activity" ? <ActivityModule /> : active === "publishing" ? <PublishingModule permissions={permissions} /> : <ModulePlaceholder section={active} onNavigate={selectSection} />}

          {showPreview && <div className="preview-overlay" role="dialog" aria-modal="true" aria-label="معاينة المحتوى"><div className="preview-modal"><div className="preview-modal-head"><div><span className="step-tag">LIVE PREVIEW</span><h2>معاينة المحتوى</h2></div><button onClick={() => setShowPreview(false)} aria-label="إغلاق المعاينة">×</button></div><div className="preview-switch"><button className={previewLocale === "ar" ? "selected" : ""} onClick={() => setPreviewLocale("ar")}>العربية</button><button className={previewLocale === "en" ? "selected" : ""} onClick={() => setPreviewLocale("en")}>English</button></div><div className="preview-page" dir={previewLocale === "ar" ? "rtl" : "ltr"}><div className="preview-brand">NDS<span>.</span></div><span className="preview-eyebrow">NDS TECHNOLOGY</span><h1>{previewLocale === "ar" ? arabicTitle : englishTitle}</h1><p>{previewLocale === "ar" ? arabicSummary : englishSummary}</p></div><p className="preview-disclaimer">معاينة محلية للمدخلات الحالية — لا تمثل صفحة منشورة.</p></div></div>}
          <footer className="admin-footer"><span>© 2026 NDS Technology. All rights reserved.</span><span>ADMIN WORKSPACE <b>•</b> UI FOUNDATION v0.1</span></footer>
        </div>
      </section>
    </main>
  );
}

type OverviewData = {
  pages: { total: number; draft: number; in_review: number; approved: number; published: number; scheduled: number } | null;
  content: { total: number; draft: number; in_review: number; approved: number; published: number; scheduled: number } | null;
  leads: { total: number; new: number } | null;
  media: { total: number } | null;
  users: { total: number } | null;
  translation_completion: number;
  pending_review: number;
  scheduled: Array<{ id: string; kind: string; title: string; publish_at: string | null; status: string }>;
  activity: Array<{ id: number; description: string; actor: string; action: string; created_at: string | null }>;
};

function Overview({ onNavigate }: { onNavigate: (key: SectionKey) => void }) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/admin/dashboard/overview", { cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message ?? "تعذر تحميل مؤشرات لوحة التحكم.");
        if (active) setData(payload.data as OverviewData);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "تعذر تحميل المؤشرات.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const scheduled = data?.scheduled ?? [];
  const activity = data?.activity ?? [];
  const pages = data?.pages;
  const content = data?.content;
  const leads = data?.leads;
  const completion = data?.translation_completion ?? 0;
  const reviewCount = data?.pending_review ?? 0;
  const formatter = new Intl.DateTimeFormat("ar-EG", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

  return <>
    <div className="overview-banner"><div className="banner-copy"><span>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).toUpperCase()}</span><h2>مرحبًا بك في مركز تحكم NDS <em>✦</em></h2><p>كل ما تحتاجه لإدارة حضور NDS Technology الرقمي — في مكان واحد.</p></div><div className="banner-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="banner-core">N<span>.</span></div><i className="spark spark-one">✦</i><i className="spark spark-two">✧</i></div></div>
    <div className="section-heading"><div><h2>نظرة عامة على الموقع</h2><p>مؤشرات مباشرة من قاعدة بيانات الموقع.</p></div><span className="updated-label"><i /> {loading ? "جارٍ تحديث البيانات" : error ? "تعذر تحديث البيانات" : "بيانات تشغيلية مباشرة"}</span></div>
    {error && <p className="overview-error" role="alert">{error}</p>}
    <div className="stats-grid">
      <StatCard icon="▤" label="إجمالي الصفحات" value={loading ? "…" : pages ? String(pages.total) : "—"} change={pages ? `منشور: ${pages.published} · مسودات: ${pages.draft}` : "لا توجد صلاحية عرض"} tone="blue" />
      <StatCard icon="◷" label="بانتظار المراجعة" value={loading ? "…" : String(reviewCount)} change={content ? `المحتوى: ${content.in_review}` : "الصفحات والمحتوى"} tone="gold" />
      <StatCard icon="◎" label="طلبات التواصل" value={loading ? "…" : leads ? String(leads.total) : "—"} change={leads ? `جديد: ${leads.new}` : "لا توجد صلاحية عرض"} tone="green" />
      <StatCard icon="文" label="اكتمال الترجمة" value={loading ? "…" : `${completion}%`} change="العربية والإنجليزية" tone="purple" />
    </div>
    <div className="overview-grid">
      <div className="dashboard-card content-health"><div className="card-heading-simple"><div><h3>صحة المحتوى والترجمة</h3><p>حالة السجلات المحفوظة فعليًا.</p></div><button onClick={() => onNavigate("pages")}>إدارة المحتوى ←</button></div><div className="health-content"><div className="donut-wrap"><div className="donut" style={{ background: `conic-gradient(#164e8f ${completion}%, #e8edf2 0)` }}><div><strong>{loading ? "…" : `${completion}%`}</strong><small>مكتمل</small></div></div></div><div className="health-legend"><div><i className="legend-ar" /><span>صفحات منشورة</span><strong>{pages?.published ?? "—"}</strong></div><div><i className="legend-en" /><span>محتوى منشور</span><strong>{content?.published ?? "—"}</strong></div><div><i className="legend-pending" /><span>بانتظار المراجعة</span><strong>{reviewCount}</strong></div></div></div></div>
      <div className="dashboard-card publish-card"><div className="card-heading-simple"><div><h3>قائمة النشر القادمة</h3><p>المحتوى الذي تم تحديد موعد نشره.</p></div><button onClick={() => onNavigate("publishing")}>عرض الكل ←</button></div>{loading ? <p className="overview-empty">جارٍ التحميل...</p> : scheduled.length ? scheduled.slice(0,5).map((item)=><div className="publish-item" key={item.id}><div className="publish-date"><strong>{item.publish_at ? new Date(item.publish_at).getDate() : "—"}</strong><small>{item.publish_at ? new Date(item.publish_at).toLocaleDateString("en-US",{month:"short"}).toUpperCase() : "—"}</small></div><div className="publish-info"><strong>{item.title}</strong><small>{item.kind} · {item.publish_at ? formatter.format(new Date(item.publish_at)) : "موعد غير محدد"}</small></div><span className="status-scheduled">مجدول</span></div>) : <p className="overview-empty">لا توجد عناصر مجدولة حاليًا.</p>}</div>
    </div>
    <div className="overview-grid lower-grid">
      <div className="dashboard-card activity-card"><div className="card-heading-simple"><div><h3>آخر الأنشطة</h3><p>آخر العمليات المسجلة في سجل التدقيق.</p></div><button onClick={() => onNavigate("activity")}>سجل النشاط ←</button></div>{loading ? <p className="overview-empty">جارٍ التحميل...</p> : activity.length ? activity.slice(0,5).map((item,index)=><div className="activity-row" key={item.id}><div className={`activity-avatar ${["avatar-blue","avatar-gold","avatar-green"][index%3]}`}>{item.actor.slice(0,2)}</div><div><strong>{item.description}</strong><small>{item.actor} · {item.created_at ? formatter.format(new Date(item.created_at)) : ""}</small></div><span>{item.action.split(" ")[0]}</span></div>) : <p className="overview-empty">لا توجد أنشطة متاحة أو لا تملك صلاحية عرض السجل.</p>}</div>
      <div className="dashboard-card quick-card"><div className="card-heading-simple"><div><h3>إجراءات سريعة</h3><p>ابدأ المهمة التالية مباشرة.</p></div></div><button onClick={() => onNavigate("pages")}><span className="quick-icon">＋</span><span><strong>إنشاء صفحة جديدة</strong><small>صفحة بمحتوى عربي وإنجليزي</small></span><b>←</b></button><button onClick={() => onNavigate("media")}><span className="quick-icon">▧</span><span><strong>رفع وسائط</strong><small>إضافة صور وملفات للمكتبة</small></span><b>←</b></button><button onClick={() => onNavigate("leads")}><span className="quick-icon">◎</span><span><strong>مراجعة طلبات التواصل</strong><small>متابعة العملاء المحتملين</small></span><b>←</b></button></div>
    </div>
  </>;
}

function StatCard({ icon, label, value, change, tone }: { icon: string; label: string; value: string; change: string; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><small className="stat-change">{change}</small><span className="stat-decoration">↗</span></div>;
}

function TranslationPanel({ locale, title, subtitle, direction, valueTitle, valueSummary, onTitle, onSummary }: { locale: string; title: string; subtitle: string; direction: "rtl" | "ltr"; valueTitle: string; valueSummary: string; onTitle: (value: string) => void; onSummary: (value: string) => void }) {
  return <section className="translation-panel" dir={direction}><div className="translation-panel-head"><div className="locale-badge">{locale === "ar" ? "ع" : "EN"}</div><div><h3>{title}</h3><small>{subtitle}</small></div><span className="complete-chip"><i /> مكتمل مبدئيًا</span></div><label>عنوان الصفحة <span>*</span><input value={valueTitle} onChange={(event) => onTitle(event.target.value)} placeholder={locale === "ar" ? "أدخل عنوان الصفحة" : "Enter page title"} /></label><label>الوصف المختصر <span>*</span><textarea value={valueSummary} onChange={(event) => onSummary(event.target.value)} rows={4} placeholder={locale === "ar" ? "اكتب وصفًا واضحًا..." : "Write a clear summary..."} /></label><div className="character-count">{valueTitle.length} / 70 {locale === "ar" ? "حرفًا" : "characters"}</div></section>;
}

function TranslationStatus({ locale, title, summary }: { locale: string; title: string; summary: string }) {
  const complete = Boolean(title.trim() && summary.trim());
  return <div className="translation-status"><div className="status-top"><span>{locale === "ar" ? "العربية" : "English"}</span><strong>{complete ? "مكتمل مبدئيًا" : "ناقص"}</strong></div><div className="progress-track"><i style={{ width: complete ? "100%" : "25%" }} /></div><small>{complete ? "العنوان والوصف متوفران" : "أضف العنوان والوصف لاستكمال الترجمة"}</small></div>;
}

function ModulePlaceholder({ section, onNavigate }: { section: SectionKey; onNavigate: (key: SectionKey) => void }) {
  const label = navigation.find((item) => item.key === section)?.label ?? "الموديول";
  return <div className="module-placeholder"><div className="placeholder-icon">✦</div><span className="step-tag">MODULE FOUNDATION</span><h2>{label}</h2><p>{sectionDescriptions[section]}</p><div className="placeholder-callout"><strong>تم تجهيز نقطة الدخول لهذا الموديول.</strong><span>سيتم بناء وظائف الإدارة وربطها بواجهات Laravel API وقاعدة البيانات ضمن المراحل التالية. لا توجد بيانات تشغيلية أو عمليات حفظ مفعّلة في هذه المرحلة.</span></div><button className="gold-button" onClick={() => onNavigate("pages")}>الانتقال إلى محرر المحتوى <span>←</span></button></div>;
}
