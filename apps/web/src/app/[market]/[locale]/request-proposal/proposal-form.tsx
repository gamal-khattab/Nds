"use client";

import { FormEvent, useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import styles from "../page.module.css";

const solutions = {
  ar: ["أنظمة ERP", "تطبيقات الجوال", "تطوير المواقع", "CRM والأتمتة", "السحابة والبنية التحتية", "التحول الرقمي"],
  en: ["ERP systems", "Mobile applications", "Web development", "CRM & automation", "Cloud & infrastructure", "Digital transformation"]
};

const sectors = {
  ar: ["التصنيع", "المقاولات", "التجزئة والتوزيع", "اللوجستيات", "الرعاية الصحية", "المطاعم والضيافة", "البصريات", "الخدمات القانونية", "قطاع آخر"],
  en: ["Manufacturing", "Construction", "Retail & distribution", "Logistics", "Healthcare", "Restaurants & hospitality", "Optical retail", "Legal services", "Other"]
};

const sizes = ["1–10", "11–50", "51–200", "201+"];

const empty = { service_interest: "", sector: "", size: "", name: "", email: "", phone: "", company: "", message: "", website: "" };

export default function ProposalForm({ market, locale }: { market: MarketCode; locale: LocaleCode }) {
  const isArabic = locale === "ar";
  const [step, setStep] = useState(1);
  const [fields, setFields] = useState(empty);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  function updateField(field: keyof typeof empty, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < 3) {
      setStep(step + 1);
      return;
    }

    setBusy(true);
    setError("");
    const { sector, size, message, ...contact } = fields;
    const details = [
      `${isArabic ? "القطاع" : "Sector"}: ${sector}`,
      `${isArabic ? "عدد الموظفين" : "Company size"}: ${size}`,
      "",
      message
    ].join("\n");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...contact, message: details, market, locale, consent })
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message);
        return;
      }
      setSent(true);
    } catch {
      setError(isArabic ? "تعذر إرسال الطلب. حاول مرة أخرى." : "Unable to send your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return <p className={styles.success} role="status">{isArabic ? "تم استلام طلبك بنجاح. سيتواصل معك فريقنا." : "Your request has been received. Our team will contact you."}</p>;
  }

  return (
    <form className={`${styles.contactForm} ${styles.proposal}`} onSubmit={submit}>
      <p className={styles.step}>{isArabic ? `الخطوة ${step} من 3` : `Step ${step} of 3`}</p>
      {step === 1 && (
        <label>{isArabic ? "الحل المطلوب" : "Solution"}
          <select value={fields.service_interest} onChange={(event) => updateField("service_interest", event.target.value)} required>
            <option value="">{isArabic ? "اختر الحل" : "Choose a solution"}</option>
            {solutions[locale].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      )}
      {step === 2 && (
        <div className={styles.contactGrid}>
          <label>{isArabic ? "القطاع" : "Sector"}
            <select value={fields.sector} onChange={(event) => updateField("sector", event.target.value)} required>
              <option value="">{isArabic ? "اختر القطاع" : "Choose a sector"}</option>
              {sectors[locale].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>{isArabic ? "عدد الموظفين" : "Company size"}
            <select value={fields.size} onChange={(event) => updateField("size", event.target.value)} required>
              <option value="">{isArabic ? "اختر الحجم" : "Choose a size"}</option>
              {sizes.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
      )}
      {step === 3 && (
        <>
          <div className={styles.contactGrid}>
            <label>{isArabic ? "الاسم بالكامل" : "Full name"}<input value={fields.name} onChange={(event) => updateField("name", event.target.value)} required maxLength={120} /></label>
            <label>{isArabic ? "البريد الإلكتروني" : "Email address"}<input type="email" value={fields.email} onChange={(event) => updateField("email", event.target.value)} required maxLength={255} /></label>
            <label>{isArabic ? "رقم الهاتف" : "Phone"}<input value={fields.phone} onChange={(event) => updateField("phone", event.target.value)} maxLength={40} placeholder={market === "sa" ? "+966" : "+20"} dir="ltr" /></label>
            <label>{isArabic ? "الشركة" : "Company"}<input value={fields.company} onChange={(event) => updateField("company", event.target.value)} maxLength={160} /></label>
          </div>
          <label>{isArabic ? "تفاصيل المشروع" : "Project details"}<textarea value={fields.message} onChange={(event) => updateField("message", event.target.value)} required minLength={10} maxLength={4800} rows={5} /></label>
          <label className={styles.honeypot} aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={fields.website} onChange={(event) => updateField("website", event.target.value)} /></label>
          <label className={styles.consent}><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /><span>{isArabic ? "أوافق على استخدام بياناتي للرد على هذا الطلب." : "I agree to the use of my details to respond to this inquiry."}</span></label>
        </>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.stepActions}>
        <button type="submit" disabled={busy}>
          {step < 3 ? (isArabic ? "التالي" : "Next") : busy ? (isArabic ? "جارٍ الإرسال..." : "Sending...") : (isArabic ? "إرسال الطلب" : "Send request")}
        </button>
        {step > 1 && <button type="button" className={styles.back} onClick={() => setStep(step - 1)} disabled={busy}>{isArabic ? "السابق" : "Back"}</button>}
      </div>
    </form>
  );
}
