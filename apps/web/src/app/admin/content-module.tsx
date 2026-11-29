"use client";

import { useEffect, useState } from "react";
import FeaturedImageField, { type FeaturedImage } from "./featured-image-field";
import { contentSections } from "@/lib/content-sections";
import { tr } from "./admin-tr";

type ContentKind = "service" | "industry" | "project" | "article";
type ContentStatus = "draft" | "in_review" | "approved" | "scheduled" | "published" | "archived";
type ContentRevision = { id: number; version: number; status: ContentStatus; created_at: string; creator?: { name: string } | null; snapshot: Record<string, unknown> };
type ContentItem = {
  id: number;
  kind: ContentKind;
  slug: string;
  status: ContentStatus;
  market_scope: Array<"sa" | "eg">;
  source_entry_id?: number | null;
  publish_slug?: string | null;
  featured_image?: FeaturedImage | null;
  translations: Array<{ locale: string; title: string; summary?: string; body?: Record<string, unknown> | null }>;
};

const statusLabels: Record<ContentStatus, string> = {
  get draft() { return tr("مسودة"); },
  get in_review() { return tr("قيد المراجعة"); },
  get approved() { return tr("معتمد"); },
  get scheduled() { return tr("مجدول"); },
  get published() { return tr("منشور"); },
  get archived() { return tr("مؤرشف"); }
};

function bodyValue(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === "string" ? value : "";
}

export default function ContentModule({ kind, label, permissions }: { kind: ContentKind; label: string; permissions: string[] }) {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [entryId, setEntryId] = useState<number | null>(null);
  const [slug, setSlug] = useState("");
  const [marketScope, setMarketScope] = useState<Array<"sa" | "eg">>(["sa", "eg"]);
  const [arabicTitle, setArabicTitle] = useState("");
  const [englishTitle, setEnglishTitle] = useState("");
  const [arabicSummary, setArabicSummary] = useState("");
  const [englishSummary, setEnglishSummary] = useState("");
  const [arabicBody, setArabicBody] = useState<Record<string, unknown>>({});
  const [englishBody, setEnglishBody] = useState<Record<string, unknown>>({});
  const [status, setStatus] = useState<ContentStatus>("draft");
  const [image, setImage] = useState<FeaturedImage | null>(null);
  const [scheduleAt, setScheduleAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [revisions, setRevisions] = useState<ContentRevision[]>([]);
  const [revisionsLoading, setRevisionsLoading] = useState(false);

  const canCreate = permissions.includes("content.create");
  const canUpdate = permissions.includes("content.update");
  const canSubmit = permissions.includes("content.submit_review");
  const canApprove = permissions.includes("content.approve");
  const canArchive = permissions.includes("content.archive");
  const canPublish = permissions.includes("content.publish");

  useEffect(() => { void refresh(); }, [kind]);

  async function refresh() {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/content?kind=${kind}&per_page=50`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل المحتوى."));
      setItems(Array.isArray(payload.data) ? payload.data : []);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر تحميل المحتوى."));
    } finally {
      setLoading(false);
    }
  }

  function newEntry() {
    setEntryId(null);
    setSlug("");
    setMarketScope(["sa", "eg"]);
    setArabicTitle("");
    setEnglishTitle("");
    setArabicSummary("");
    setEnglishSummary("");
    setArabicBody({});
    setEnglishBody({});
    setStatus("draft");
    setImage(null);
    setScheduleAt("");
    setNotice("");
    setRevisions([]);
  }

  async function openEntry(id: number) {
    setNotice("");
    try {
      const response = await fetch(`/api/admin/content/${id}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر فتح السجل."));
      const entry = payload.data as ContentItem;
      const ar = entry.translations.find((translation) => translation.locale === "ar");
      const en = entry.translations.find((translation) => translation.locale === "en");
      setEntryId(entry.id);
      setSlug(entry.slug);
      setMarketScope(entry.market_scope);
      setStatus(entry.status);
      setImage(entry.featured_image ?? null);
      setArabicTitle(ar?.title ?? "");
      setEnglishTitle(en?.title ?? "");
      setArabicSummary(ar?.summary ?? "");
      setEnglishSummary(en?.summary ?? "");
      setArabicBody(ar?.body ?? {});
      setEnglishBody(en?.body ?? {});
      setRevisionsLoading(true);
      try {
        const historyResponse = await fetch(`/api/admin/content/${id}/revisions`);
        const historyPayload = await historyResponse.json();
        if (!historyResponse.ok) throw new Error(historyPayload.message ?? tr("تعذر تحميل سجل الإصدارات."));
        setRevisions(Array.isArray(historyPayload.data) ? historyPayload.data : []);
      } catch (historyError) {
        setRevisions([]);
        setNotice(historyError instanceof Error ? historyError.message : tr("تعذر تحميل سجل الإصدارات."));
      } finally {
        setRevisionsLoading(false);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر فتح السجل."));
    }
  }

  async function createDraftFromPublished() {
    if (!entryId) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/content/${entryId}/create-draft`, { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر إنشاء نسخة مسودة."));
      const draft = payload.data as ContentItem;
      const ar = draft.translations.find((translation) => translation.locale === "ar");
      const en = draft.translations.find((translation) => translation.locale === "en");
      setEntryId(draft.id);
      setSlug(draft.slug);
      setMarketScope(draft.market_scope);
      setStatus("draft");
      setImage(draft.featured_image ?? null);
      setArabicTitle(ar?.title ?? "");
      setEnglishTitle(en?.title ?? "");
      setArabicSummary(ar?.summary ?? "");
      setEnglishSummary(en?.summary ?? "");
      setArabicBody(ar?.body ?? {});
      setEnglishBody(en?.body ?? {});
      setRevisions([]);
      setScheduleAt("");
      setNotice(tr("تم إنشاء نسخة مسودة مستقلة. المحتوى المنشور لم يتغير."));
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر إنشاء المسودة."));
    } finally {
      setSaving(false);
    }
  }


  async function restoreRevision(revision: ContentRevision) {
    if (!entryId || status !== "published" || !canCreate) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/content/" + entryId + "/revisions/" + revision.id + "/restore", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذرت استعادة الإصدار كمسودة."));
      const draft = payload.data as ContentItem;
      const ar = draft.translations.find((translation) => translation.locale === "ar");
      const en = draft.translations.find((translation) => translation.locale === "en");
      setEntryId(draft.id);
      setSlug(draft.slug);
      setMarketScope(draft.market_scope);
      setStatus("draft");
      setImage(draft.featured_image ?? null);
      setArabicTitle(ar?.title ?? "");
      setEnglishTitle(en?.title ?? "");
      setArabicSummary(ar?.summary ?? "");
      setEnglishSummary(en?.summary ?? "");
      setArabicBody(ar?.body ?? {});
      setEnglishBody(en?.body ?? {});
      setRevisions([]);
      setNotice(tr("تم إنشاء مسودة جديدة من الإصدار المحدد. المحتوى المنشور لم يتغير."));
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذرت استعادة الإصدار."));
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    if (!slug.trim() || marketScope.length === 0) {
      setNotice(tr("أدخل الرابط وحدد سوقًا واحدًا على الأقل."));
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(entryId ? `/api/admin/content/${entryId}` : "/api/admin/content", {
        method: entryId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          kind,
          slug: slug.trim(),
          market_scope: marketScope,
          featured_media_id: image?.id ?? null,
          translations: {
            ar: { title: arabicTitle, summary: arabicSummary, body: arabicBody },
            en: { title: englishTitle, summary: englishSummary, body: englishBody }
          }
        })
      });
      const payload = await response.json();
      if (!response.ok) {
        const detail = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
        throw new Error(detail ?? tr("تعذر حفظ المحتوى."));
      }
      setEntryId(payload.data.id);
      setStatus(payload.data.status);
      setNotice(tr("تم حفظ المسودة وتسجيل إصدار جديد."));
      const historyResponse = await fetch(`/api/admin/content/${payload.data.id}/revisions`);
      const historyPayload = await historyResponse.json();
      if (historyResponse.ok) setRevisions(Array.isArray(historyPayload.data) ? historyPayload.data : []);
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر حفظ المحتوى."));
    } finally {
      setSaving(false);
    }
  }

  async function workflow(action: "submit-review" | "approve" | "publish" | "schedule" | "return-to-draft" | "unschedule" | "archive" | "unarchive") {
    if (!entryId) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/content/${entryId}/${action}`, { method: "POST", ...(action === "schedule" ? { headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ publish_at: new Date(scheduleAt).toISOString() }) } : {}) });
      const payload = await response.json();
      if (!response.ok) {
        const detail = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
        throw new Error(detail ?? tr("تعذر تنفيذ الإجراء."));
      }
      setStatus(payload.data.status);
      setNotice(({ "submit-review": tr("تم إرسال المحتوى للمراجعة."), approve: tr("تم اعتماد المحتوى."), publish: tr("تم نشر المحتوى."), schedule: tr("تمت جدولة نشر المحتوى."), "return-to-draft": tr("تمت إعادة المحتوى إلى مسودة."), unschedule: tr("تم إلغاء جدولة النشر."), archive: tr("تمت أرشفة المحتوى."), unarchive: tr("تم استرجاع المحتوى كمسودة.") })[action]);
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر تنفيذ الإجراء."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="content-module">
      <div className="content-module-header">
        <div><h2>{label}</h2><p>{tr("إدارة المحتوى والترجمات والأسواق من مساحة واحدة.")}</p></div>
        <button className="gold-button" onClick={newEntry} disabled={!canCreate}>{tr("＋ إضافة سجل")}</button>
      </div>
      <div className="content-module-grid">
        <div className="content-list-card">
          <h3>{tr("السجلات الحالية")}</h3>
          {loading ? <p className="content-empty">{tr("جارٍ التحميل...")}</p> : items.length === 0 ? <p className="content-empty">{tr("لا توجد سجلات في هذا القسم بعد.")}</p> : items.map((item) => (
            <button key={item.id} className={`content-list-row ${entryId === item.id ? "selected" : ""}`} onClick={() => openEntry(item.id)}>
              <span><strong>{item.translations.find((translation) => translation.locale === "ar")?.title ?? item.slug}</strong><small dir="ltr">{item.slug}</small></span>
              <i className={`content-status status-${item.status}`}>{statusLabels[item.status]}</i>
            </button>
          ))}
        </div>
        <div className="content-editor-card">
          <div className="content-editor-head"><div><h3>{entryId ? tr("تحرير السجل") : tr("سجل جديد")}</h3><p>{tr("أدخل المحتوى العربي والإنجليزي معًا.")}</p></div><span className="content-status status-draft">{statusLabels[status]}</span></div>
          <label className="content-slug">{tr("الرابط")} <input value={slug} onChange={(event) => setSlug(event.target.value)} dir="ltr" placeholder="content-slug" /></label>
          <div className="content-market">
            <label><input type="checkbox" checked={marketScope.includes("sa")} onChange={(event) => setMarketScope((current) => event.target.checked ? [...current, "sa"] : current.filter((item) => item !== "sa"))} /> {tr("السعودية")}</label>
            <label><input type="checkbox" checked={marketScope.includes("eg")} onChange={(event) => setMarketScope((current) => event.target.checked ? [...current, "eg"] : current.filter((item) => item !== "eg"))} /> {tr("مصر")}</label>
          </div>
          <div className="content-translation-grid">
            <div dir="rtl"><h4>{tr("العربية")}</h4><label>{tr("العنوان")}<input value={arabicTitle} onChange={(event) => setArabicTitle(event.target.value)} /></label><label>{tr("الوصف")}<textarea rows={4} value={arabicSummary} onChange={(event) => setArabicSummary(event.target.value)} /></label></div>
            <div dir="ltr"><h4>English</h4><label>Title<input value={englishTitle} onChange={(event) => setEnglishTitle(event.target.value)} /></label><label>Summary<textarea rows={4} value={englishSummary} onChange={(event) => setEnglishSummary(event.target.value)} /></label></div>
          </div>
          <div className="content-translation-grid">
            <div dir="rtl"><label>{tr("المحتوى التفصيلي")}<textarea rows={7} value={bodyValue(arabicBody, "content")} onChange={(event) => setArabicBody((current) => ({ ...current, content: event.target.value }))} placeholder={tr("اكتب محتوى السجل باللغة العربية...")} /></label></div>
            <div dir="ltr"><label>Detailed content<textarea rows={7} value={bodyValue(englishBody, "content")} onChange={(event) => setEnglishBody((current) => ({ ...current, content: event.target.value }))} placeholder="Write the full content in English..." /></label></div>
          </div>
          {contentSections[kind].map((section) => (
            <div className="content-translation-grid" key={section.key}>
              <div dir="rtl"><label>{section.ar}{section.type !== "text" && tr(" — عنصر في كل سطر")}<textarea rows={3} value={bodyValue(arabicBody, section.key)} onChange={(event) => setArabicBody((current) => ({ ...current, [section.key]: event.target.value }))} /></label></div>
              <div dir="ltr"><label>{section.en}{section.type !== "text" && " — one item per line"}<textarea rows={3} value={bodyValue(englishBody, section.key)} onChange={(event) => setEnglishBody((current) => ({ ...current, [section.key]: event.target.value }))} /></label></div>
            </div>
          ))}
          <FeaturedImageField key={entryId ?? "new"} value={image} onChange={setImage} editable={status === "draft" && (entryId ? canUpdate : canCreate)} canBrowse={permissions.includes("media.view")} />
          {notice && <p className="content-notice" role="status">{notice}</p>}
          <div className="content-actions">
            <button className="gold-button" onClick={save} disabled={saving || !canCreate && !entryId || Boolean(entryId && (!canUpdate || status !== "draft"))}>{saving ? tr("جارٍ الحفظ...") : tr("حفظ المسودة")}</button>
            {entryId && status === "draft" && canSubmit && <button className="outline-button" onClick={() => workflow("submit-review")} disabled={saving}>{tr("إرسال للمراجعة")}</button>}
            {entryId && status === "in_review" && canApprove && <button className="outline-button" onClick={() => workflow("approve")} disabled={saving}>{tr("اعتماد")}</button>}
            {entryId && (status === "in_review" || status === "approved") && canApprove && <button className="outline-button" onClick={() => workflow("return-to-draft")} disabled={saving}>{tr("إرجاع إلى مسودة")}</button>}
            {entryId && status === "scheduled" && canPublish && <button className="outline-button" onClick={() => workflow("unschedule")} disabled={saving}>{tr("إلغاء الجدولة")}</button>}
            {entryId && status !== "archived" && canArchive && <button className="outline-button" onClick={() => workflow("archive")} disabled={saving}>{tr("أرشفة")}</button>}
            {entryId && status === "archived" && canArchive && <button className="outline-button" onClick={() => workflow("unarchive")} disabled={saving}>{tr("استرجاع كمسودة")}</button>}
            {entryId && status === "published" && canCreate && <button className="outline-button" onClick={createDraftFromPublished} disabled={saving}>{tr("إنشاء نسخة مسودة")}</button>}
            {entryId && status === "approved" && canPublish && <><button className="outline-button" onClick={() => workflow("publish")} disabled={saving}>{tr("نشر الآن")}</button><input className="schedule-datetime" type="datetime-local" value={scheduleAt} onChange={(event) => setScheduleAt(event.target.value)} aria-label={tr("موعد نشر المحتوى")} /><button className="outline-button" onClick={() => workflow("schedule")} disabled={saving || !scheduleAt}>{tr("جدولة")}</button></>}
          </div>
        </div>
        {entryId && (
          <section className="content-revision-history" aria-label={tr("سجل إصدارات المحتوى")}>
            <div className="content-editor-head"><div><h3>{tr("سجل الإصدارات")}</h3><p>{tr("نسخ محفوظة تلقائيًا عند الحفظ وتغيير حالة النشر.")}</p></div><span>{revisions.length} {tr("إصدار")}</span></div>
            {revisionsLoading ? <p className="content-empty">{tr("جارٍ تحميل السجل...")}</p> : revisions.length === 0 ? <p className="content-empty">{tr("لا توجد إصدارات مسجلة.")}</p> : (
              <ol>
                {revisions.map((revision) => (
                  <li key={revision.id}>
                    <div><strong>{tr("الإصدار #")}{revision.version}</strong><span className={`content-status status-${revision.status}`}>{statusLabels[revision.status]}</span></div>
                    <small>{new Date(revision.created_at).toLocaleString("ar-EG")} · {revision.creator?.name ?? tr("النظام")}</small>
                    <details><summary>{tr("عرض نسخة JSON المحفوظة")}</summary><pre dir="ltr">{JSON.stringify(revision.snapshot, null, 2)}</pre></details>{status === "published" && canCreate && <button className="outline-button" disabled={saving} onClick={() => void restoreRevision(revision)}>{tr("استعادة كمسودة جديدة")}</button>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </div>
    </section>
  );
}
