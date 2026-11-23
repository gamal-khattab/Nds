import type { Metadata } from "next";
import LoginForm from "./login-form";
import styles from "./login.module.css";

export const metadata: Metadata = {
  title: "تسجيل الدخول | NDS Technology",
  robots: { index: false, follow: false }
};

export default function AdminLoginPage() {
  return (
    <main className={styles.page} dir="rtl">
      <section className={styles.panel}>
        <a href="/" className={styles.brand}>NDS<span>.</span></a>
        <div className={styles.eyebrow}>SECURE ADMINISTRATION</div>
        <h1>مرحبًا بعودتك</h1>
        <p className={styles.intro}>سجّل الدخول للوصول إلى مركز إدارة موقع NDS Technology.</p>
        <LoginForm />
        <div className={styles.security}><span>♢</span> اتصال آمن · صلاحيات حسب دور المستخدم</div>
      </section>
      <aside className={styles.visual}>
        <div className={styles.visualMark}>N<span>.</span></div>
        <div className={styles.visualCopy}>
          <span>ONE PLATFORM. TWO MARKETS.</span>
          <h2>إدارة موحّدة<br />لحضور رقمي متكامل.</h2>
          <p>Saudi Arabia · Egypt</p>
        </div>
        <div className={styles.visualFooter}>NDS TECHNOLOGY · CONTROL CENTER</div>
      </aside>
    </main>
  );
}
