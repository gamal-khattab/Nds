"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./admin-icons";
import { useAdminLocale } from "./admin-locale";
import { sanitizeAppearance, type AppearanceFile, type MarketKey } from "@/lib/appearance-shared";

const T = {
  ar: {
    title: "خلفية الموقع", sub: "الصورة الظاهرة خلف الواجهة الرئيسية. أي اختيار هنا يُنشر على الموقع مباشرة.",
    markets: { sa: "السعودية", eg: "مصر" }, current: "الخلفية الحالية", presets: "صور جاهزة", upload: "رفع صورة جديدة",
    drop: "اسحب صورة هنا أو اضغط للاختيار", hint: "JPG أو PNG أو WebP · حتى 8 ميجا", uploading: "جارٍ الرفع...",
    apply: "تطبيق على", pickMarket: "اختر سوقًا واحدًا على الأقل", done: "تم تغيير الخلفية ونشرها", fail: "تعذر تغيير الخلفية",
    badType: "الصيغة غير مدعومة", tooBig: "الحجم أكبر من 8 ميجا", more: "مزيد من التحكم", readOnly: "عرض فقط — تحتاج صلاحية settings.manage للتعديل.",
    names: { "/images/hero-bg.jpg": "أفق الرياض والقاهرة", "/images/hero-sa.jpg": "السعودية", "/images/hero-eg.jpg": "مصر" }
  },
  en: {
    title: "Site background", sub: "The image behind the home hero. Any choice here is published to the site immediately.",
    markets: { sa: "Saudi Arabia", eg: "Egypt" }, current: "Current background", presets: "Ready-made images", upload: "Upload a new image",
    drop: "Drop an image here or click to choose", hint: "JPG, PNG or WebP · up to 8 MB", uploading: "Uploading...",
    apply: "Apply to", pickMarket: "Choose at least one market", done: "Background changed and published", fail: "Could not change the background",
    badType: "Unsupported format", tooBig: "Larger than 8 MB", more: "More controls", readOnly: "View only — editing needs the settings.manage permission.",
    names: { "/images/hero-bg.jpg": "Riyadh & Cairo skyline", "/images/hero-sa.jpg": "Saudi Arabia", "/images/hero-eg.jpg": "Egypt" }
  }
};

const PRESETS = ["/images/hero-bg.jpg", "/images/hero-sa.jpg", "/images/hero-eg.jpg"] as const;

export default function SiteBackgroundField() {
  const locale = useAdminLocale();
  const t = T[locale];
  const [file, setFile] = useState<AppearanceFile | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [targets, setTargets] = useState<Record<MarketKey, boolean>>({ sa: true, eg: true });
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const flash = useCallback((ok: boolean, text: string) => setToast({ ok, text }), []);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/appearance", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = await response.json();
        if (!alive) return;
        setFile(sanitizeAppearance(payload.data));
        setCanManage(Boolean(payload.canManage));
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  async function apply(src: string) {
    if (!file || !canManage || busy) return;
    const chosen = (Object.keys(targets) as MarketKey[]).filter((key) => targets[key]);
    if (!chosen.length) { flash(false, t.pickMarket); return; }
    setBusy(true);
    try {
      const markets = JSON.parse(JSON.stringify(file.markets)) as AppearanceFile["markets"];
      for (const key of chosen) { markets[key].bg.src = src; markets[key].bg.posX = 50; markets[key].bg.posY = 50; }
      const response = await fetch("/api/admin/appearance", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ markets }) });
      const payload = await response.json();
      if (!response.ok) throw new Error("save");
      setFile(sanitizeAppearance(payload.data));
      flash(true, t.done);
    } catch {
      flash(false, t.fail);
    } finally {
      setBusy(false);
    }
  }

  async function upload(picked: File) {
    if (!/^image\/(jpeg|png|webp)$/.test(picked.type)) { flash(false, t.badType); return; }
    if (picked.size > 8 * 1024 * 1024) { flash(false, t.tooBig); return; }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", picked);
      const response = await fetch("/api/admin/appearance/upload", { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok || typeof payload.src !== "string") throw new Error("upload");
      setBusy(false);
      await apply(payload.src);
    } catch {
      flash(false, t.fail);
      setBusy(false);
    }
  }

  if (!file) return null;

  return (
    <section className="sbf">
      <header className="sbf-head">
        <span className="ov-chip tone-teal"><Icon name="image" size={18} /></span>
        <div><h3>{t.title}</h3><p>{t.sub}</p></div>
        <button type="button" className="ap-btn" onClick={() => { window.location.hash = "appearance"; }}><Icon name="palette" size={15} />{t.more}</button>
      </header>
      {!canManage && <p className="ap-note"><Icon name="lock" size={15} />{t.readOnly}</p>}

      <div className="sbf-body">
        <div>
          <h4>{t.current}</h4>
          <div className="sbf-current">
            {(["sa", "eg"] as const).map((key) => (
              <figure key={key}>
                <img src={file.markets[key].bg.src} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                <figcaption>{t.markets[key]}</figcaption>
              </figure>
            ))}
          </div>
        </div>

        <fieldset className="sbf-pick" disabled={!canManage || busy}>
          <h4>{t.presets}</h4>
          <div className="sbf-presets">
            {PRESETS.map((src) => (
              <button type="button" key={src} className="sbf-thumb" onClick={() => void apply(src)}>
                <img src={src} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                <span>{t.names[src]}</span>
              </button>
            ))}
          </div>

          <h4>{t.upload}</h4>
          <div className={`ap-drop ${drag ? "is-drag" : ""}`}
            onClick={() => input.current?.click()}
            onDragOver={(event) => { event.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(event) => { event.preventDefault(); setDrag(false); const f = event.dataTransfer.files[0]; if (f) void upload(f); }}
            role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") input.current?.click(); }}>
            <Icon name="upload" size={20} />
            <strong>{busy ? t.uploading : t.drop}</strong>
            <small>{t.hint}</small>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const f = event.target.files?.[0]; if (f) void upload(f); event.target.value = ""; }} />
          </div>

          <div className="sbf-targets">
            <b>{t.apply}</b>
            {(["sa", "eg"] as const).map((key) => (
              <label key={key}><input type="checkbox" checked={targets[key]} onChange={(event) => setTargets((current) => ({ ...current, [key]: event.target.checked }))} />{t.markets[key]}</label>
            ))}
          </div>
        </fieldset>
      </div>
      {toast && <div className={`ap-toast ${toast.ok ? "ok" : "bad"}`} role="status">{toast.text}</div>}
    </section>
  );
}
