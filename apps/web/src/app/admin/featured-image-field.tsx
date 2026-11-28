"use client";

import { useState } from "react";

export type FeaturedImage = { id: number; url: string };
type ImageAsset = FeaturedImage & { original_name: string };

export default function FeaturedImageField({ value, onChange, editable, canBrowse }: { value: FeaturedImage | null; onChange: (image: FeaturedImage | null) => void; editable: boolean; canBrowse: boolean }) {
  const [assets, setAssets] = useState<ImageAsset[]>([]);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load(nextPage: number) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/media?type=image&page=${nextPage}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "تعذر تحميل الصور.");
      const loaded: ImageAsset[] = Array.isArray(payload.data) ? payload.data : [];
      setAssets((current) => nextPage === 1 ? loaded : [...current, ...loaded]);
      setPage(nextPage);
      setHasMore(nextPage < (payload.last_page ?? 1));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تحميل الصور.");
    } finally {
      setLoading(false);
    }
  }

  function toggle() {
    if (!open) void load(1);
    setOpen(!open);
  }

  return (
    <div className="featured-image-field">
      <span className="featured-image-label">الصورة الرئيسية</span>
      {value ? <img className="featured-image-preview" src={value.url} alt="الصورة الرئيسية المختارة" /> : <p className="content-empty">لا توجد صورة مختارة.</p>}
      {editable && (
        <div className="featured-image-actions">
          {canBrowse && <button type="button" className="outline-button" onClick={toggle}>{open ? "إغلاق المكتبة" : "اختيار من مكتبة الوسائط"}</button>}
          {value && <button type="button" className="outline-button" onClick={() => onChange(null)}>إزالة الصورة</button>}
        </div>
      )}
      {editable && open && (
        <div>
          {error && <p className="content-notice" role="alert">{error}</p>}
          {!loading && !error && assets.length === 0 && <p className="content-empty">لا توجد صور بعد. ارفعها من مكتبة الوسائط.</p>}
          <div className="featured-image-grid">
            {assets.map((asset) => (
              <button type="button" key={asset.id} className={value?.id === asset.id ? "selected" : ""} title={asset.original_name} onClick={() => { onChange({ id: asset.id, url: asset.url }); setOpen(false); }}>
                <img src={asset.url} alt={asset.original_name} loading="lazy" />
              </button>
            ))}
          </div>
          {loading && <p className="content-empty">جارٍ تحميل الصور...</p>}
          {!loading && hasMore && <button type="button" className="outline-button" onClick={() => void load(page + 1)}>تحميل المزيد</button>}
        </div>
      )}
    </div>
  );
}
