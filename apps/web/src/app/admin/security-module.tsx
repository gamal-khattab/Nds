"use client";

import { FormEvent, useEffect, useState } from "react";
import QRCode from "qrcode";
import styles from "./users-module.module.css";
import { tr } from "./admin-tr";

export default function SecurityModule() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [secret, setSecret] = useState("");
  const [qr, setQr] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((payload) => setEnabled(Boolean(payload.data?.mfa_enabled)))
      .catch(() => setNotice(tr("تعذر تحميل حالة الحساب.")));
  }, []);

  async function send(action: "setup" | "confirm" | "disable", body: Record<string, string>) {
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/auth/mfa/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body)
      });
      const payload = await response.json();
      if (!response.ok) {
        const details = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
        setNotice(details ?? tr("تعذر تنفيذ الطلب."));
        return null;
      }
      return payload;
    } catch {
      setNotice(tr("تعذر الاتصال بالخدمة."));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enabled) {
      if (!await send("disable", { password, code })) return;
      setEnabled(false);
      setRecoveryCodes([]);
      setNotice(tr("تم إيقاف التحقق بخطوتين."));
    } else if (!secret) {
      const payload = await send("setup", { password });
      if (!payload) return;
      setSecret(payload.data.secret);
      setQr(await QRCode.toDataURL(payload.data.otpauth_url, { margin: 1, width: 200 }));
    } else {
      const payload = await send("confirm", { code });
      if (!payload) return;
      setRecoveryCodes(payload.data.recovery_codes);
      setEnabled(true);
      setSecret("");
      setQr("");
      setNotice(tr("تم تفعيل التحقق بخطوتين."));
    }
    setPassword("");
    setCode("");
  }

  return <section className={styles.module}>
    <header className={styles.header}>
      <div><span className={styles.eyebrow}>ACCOUNT SECURITY</span><h2>{tr("أمان الحساب")}</h2><p>{tr("التحقق بخطوتين عبر تطبيق مصادقة مثل Google Authenticator أو Microsoft Authenticator.")}</p></div>
      <div className={styles.count}><strong>{enabled === null ? "…" : enabled ? tr("مفعّل") : tr("متوقف")}</strong><span>{tr("التحقق بخطوتين")}</span></div>
    </header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}
    {recoveryCodes.length > 0 && <div className={styles.createCard}>
      <div className={styles.cardTitle}><h3>{tr("رموز الاسترداد")}</h3><span>SHOWN ONCE</span></div>
      <p>{tr("احفظها في مكان آمن. كل رمز يعمل مرة واحدة ولن تظهر مرة أخرى.")}</p>
      <pre dir="ltr">{recoveryCodes.join("\n")}</pre>
    </div>}
    {enabled !== null && <form className={styles.createCard} onSubmit={submit}>
      <div className={styles.cardTitle}><h3>{enabled ? tr("إيقاف التحقق بخطوتين") : tr("تفعيل التحقق بخطوتين")}</h3></div>
      {qr && <>
        <p>{tr("امسح الرمز بتطبيق المصادقة، أو أدخل المفتاح يدويًا، ثم اكتب الرمز الظاهر.")}</p>
        <img src={qr} width={200} height={200} alt={tr("رمز QR لإعداد تطبيق المصادقة")} />
        <pre dir="ltr">{secret}</pre>
      </>}
      <div className={styles.fields}>
        {(enabled || !secret) && <label>{tr("كلمة المرور الحالية")}<input type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required maxLength={255} /></label>}
        {(enabled || secret) && <label>{enabled ? tr("رمز التحقق أو رمز الاسترداد") : tr("رمز التحقق")}<input dir="ltr" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.trim())} required maxLength={enabled ? 32 : 6} /></label>}
      </div>
      <button className={styles.primary} disabled={saving}>{saving ? tr("جارٍ التنفيذ...") : enabled ? tr("إيقاف") : secret ? tr("تأكيد التفعيل") : tr("بدء الإعداد")}</button>
    </form>}
  </section>;
}
