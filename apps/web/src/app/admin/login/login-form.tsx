"use client";

import { FormEvent, useState } from "react";
import { loginText, localizeApiMessage, type LoginLocale } from "./login-i18n";
import styles from "./login.module.css";

export default function LoginForm({ locale }: { locale: LoginLocale }) {
  const t = loginText[locale];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [needsOtp, setNeedsOtp] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, password, ...(needsOtp ? { otp } : {}) })
      });
      const payload = await response.json();
      if (!response.ok) {
        if (payload.mfaRequired) setNeedsOtp(true);
        setError(localizeApiMessage(locale, payload.message) ?? t.errLogin);
        return;
      }
      window.location.assign("/admin");
    } catch {
      setError(t.errServer);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="admin-email">{t.email}</label>
      <input
        id="admin-email"
        type="email"
        autoComplete="username"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="name@company.com"
        required
      />
      <label htmlFor="admin-password">{t.password}</label>
      <input
        id="admin-password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder={t.passwordPlaceholder}
        required
      />
      {needsOtp && <>
        <label htmlFor="admin-otp">{t.otp}</label>
        <input
          id="admin-otp"
          type="text"
          dir="ltr"
          autoComplete="one-time-code"
          value={otp}
          onChange={(event) => setOtp(event.target.value)}
          maxLength={32}
          autoFocus
          required
        />
      </>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="submit" disabled={loading}>
        {loading ? t.checking : t.submit}
        <span>{t.arrow}</span>
      </button>
      <p className={styles.note}>{t.note}</p>
    </form>
  );
}
