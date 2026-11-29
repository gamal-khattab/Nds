"use client";

import { ChangeEvent, useEffect, useState } from "react";
import { tr } from "./admin-tr";

type MediaAsset = {
  id: number;
  original_name: string;
  mime_type: string;
  file_size: number;
  width?: number | null;
  height?: number | null;
  url: string;
  translations: Array<{ locale: string; alt_text?: string | null; caption?: string | null }>;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaModule({ permissions }: { permissions: string[] }) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [arabicAlt, setArabicAlt] = useState("");
  const [englishAlt, setEnglishAlt] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");

  const canUpload = permissions.includes("media.upload");
  const canDelete = permissions.includes("media.delete");

  useEffect(() => { void refresh(); }, []);

  async function refresh() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/media");
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل مكتبة الوسائط."));
      setAssets(Array.isArray(payload.data) ? payload.data : []);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر تحميل مكتبة الوسائط."));
    } finally {
      setLoading(false);
    }
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
  }

  async function upload() {
    if (!file) {
      setNotice(tr("اختر ملفًا أولًا."));
      return;
    }
    setUploading(true);
    setNotice("");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("translations[ar][alt_text]", arabicAlt);
    formData.append("translations[en][alt_text]", englishAlt);

    try {
      const response = await fetch("/api/admin/media", { method: "POST", body: formData });
      const payload = await response.json();
      if (!response.ok) {
        const detail = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
        throw new Error(detail ?? tr("تعذر رفع الملف."));
      }
      setFile(null);
      setArabicAlt("");
      setEnglishAlt("");
      setNotice(tr("تم رفع الملف وحفظ بياناته بنجاح."));
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر رفع الملف."));
    } finally {
      setUploading(false);
    }
  }

  async function removeAsset(asset: MediaAsset) {
    if (!window.confirm(tr("هل تريد حذف الملف {x}؟").replace("{x}", asset.original_name))) return;
    try {
      const response = await fetch(`/api/admin/media/${asset.id}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر حذف الملف."));
      setAssets((current) => current.filter((item) => item.id !== asset.id));
      setNotice(tr("تم حذف الملف."));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر حذف الملف."));
    }
  }

  return (
    <section className="media-module">
      {canUpload && <div className="media-upload-card">
        <div><h2>{tr("إضافة ملفات إلى مكتبة الوسائط")}</h2><p>{tr("الأنواع المدعومة: JPG, PNG, WebP, PDF · الحد الأقصى 10MB.")}</p></div>
        <label className="media-file-picker">{tr("اختيار ملف")}<input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" onChange={chooseFile} /></label>
        {file && <p className="media-selected-file">{file.name} · {formatBytes(file.size)}</p>}
        <div className="media-alt-grid">
          <label>{tr("النص البديل — العربية")}<input value={arabicAlt} onChange={(event) => setArabicAlt(event.target.value)} maxLength={250} placeholder={tr("وصف الصورة لقارئات الشاشة")} /></label>
          <label dir="ltr">Alt text — English<input value={englishAlt} onChange={(event) => setEnglishAlt(event.target.value)} maxLength={250} placeholder="Describe the image" /></label>
        </div>
        <button className="gold-button" onClick={upload} disabled={uploading || !file}>{uploading ? tr("جارٍ الرفع...") : tr("رفع الملف")}</button>
      </div>}
      {notice && <p className="media-notice" role="status">{notice}</p>}
      <div className="media-library-heading"><div><h2>{tr("مكتبة الملفات")}</h2><p>{tr("الملفات المخزنة على مساحة الوسائط الخاصة بالموقع.")}</p></div><span>{assets.length} {tr("ملف")}</span></div>
      {loading ? <p className="media-empty">{tr("جارٍ تحميل الملفات...")}</p> : assets.length === 0 ? <p className="media-empty">{tr("لا توجد ملفات حتى الآن.")}</p> : (
        <div className="media-grid">
          {assets.map((asset) => (
            <article className="media-card" key={asset.id}>
              <div className="media-preview">
                {asset.mime_type.startsWith("image/") ? <img src={asset.url} alt={asset.translations.find((item) => item.locale === "ar")?.alt_text ?? asset.original_name} /> : <span className="media-pdf">PDF</span>}
              </div>
              <div className="media-card-info"><strong title={asset.original_name}>{asset.original_name}</strong><small>{formatBytes(asset.file_size)} · {asset.width && asset.height ? `${asset.width}×${asset.height}` : asset.mime_type}</small></div>
              <div className="media-card-actions"><a href={asset.url} target="_blank" rel="noreferrer">{tr("فتح الملف ↗")}</a>{canDelete && <button onClick={() => removeAsset(asset)}>{tr("حذف")}</button>}</div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
