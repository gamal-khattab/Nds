"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import styles from "./users-module.module.css";
import { tr } from "./admin-tr";

type Role = { id: number; name: string; slug: string; permissions?: Array<{ id: number; name: string; slug: string; module: string }> };
type User = { id: number; name: string; email: string; roles: Array<{ id: number; name: string; slug: string }>; created_at: string; disabled_at?: string | null; markets?: string[] | null; mfa_enabled_at?: string | null };

const marketOptions = [{ value: "", get label() { return tr("كل الأسواق"); } }, { value: "sa", get label() { return tr("السعودية فقط"); } }, { value: "eg", get label() { return tr("مصر فقط"); } }];

export default function UsersModule({ permissions }: { permissions: string[] }) {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<number[]>([]);
  const [market, setMarket] = useState("");
  const [saving, setSaving] = useState(false);
  const canCreate = permissions.includes("users.create") && permissions.includes("users.assign_roles");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [usersResponse, rolesResponse] = await Promise.all([
        fetch("/api/admin/users?per_page=100", { cache: "no-store" }),
        fetch("/api/admin/roles", { cache: "no-store" })
      ]);
      const [usersPayload, rolesPayload] = await Promise.all([usersResponse.json(), rolesResponse.json()]);
      if (!usersResponse.ok) throw new Error(usersPayload.message ?? tr("تعذر تحميل المستخدمين."));
      if (!rolesResponse.ok) throw new Error(rolesPayload.message ?? tr("تعذر تحميل الأدوار."));
      setUsers(Array.isArray(usersPayload.data) ? usersPayload.data : []);
      setRoles(Array.isArray(rolesPayload.data) ? rolesPayload.data : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : tr("تعذر الاتصال بالخدمة."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, email, password, role_ids: selectedRoles, markets: market ? [market] : null })
      });
      const payload = await response.json();
      if (!response.ok) {
        const details = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
        throw new Error(details ?? tr("تعذر إنشاء المستخدم."));
      }
      setName(""); setEmail(""); setPassword(""); setSelectedRoles([]); setMarket("");
      setNotice(tr("تم إنشاء حساب المستخدم وإسناد الأدوار بنجاح."));
      await load();
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : tr("تعذر إنشاء المستخدم."));
    } finally {
      setSaving(false);
    }
  }

  async function changeRoles(user: User, roleIds: number[]) {
    setNotice("");
    const response = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ role_ids: roleIds })
    });
    const payload = await response.json();
    if (!response.ok) {
      const details = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
      setNotice(details ?? tr("تعذر تحديث صلاحيات المستخدم."));
      return;
    }
    setNotice(tr("تم تحديث الأدوار بنجاح."));
    await load();
  }

  async function toggleActive(user: User) {
    setNotice("");
    const response = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ is_active: Boolean(user.disabled_at) })
    });
    const payload = await response.json();
    if (!response.ok) {
      const details = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
      setNotice(details ?? tr("تعذر تحديث حالة الحساب."));
      return;
    }
    setNotice(user.disabled_at ? tr("تم تفعيل الحساب.") : tr("تم تعطيل الحساب وإنهاء جلساته."));
    await load();
  }

  async function updateUser(user: User, changes: { markets: string[] | null } | { reset_mfa: true }, success: string) {
    setNotice("");
    const response = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(changes)
    });
    const payload = await response.json();
    if (!response.ok) {
      const details = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
      setNotice(details ?? tr("تعذر تحديث الحساب."));
      return;
    }
    setNotice(success);
    await load();
  }

  const visibleUsers = users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(query.toLowerCase()));

  return <section className={styles.module}>
    <header className={styles.header}>
      <div><span className={styles.eyebrow}>ACCESS CONTROL</span><h2>{tr("المستخدمون والصلاحيات")}</h2><p>{tr("إدارة حسابات فريق الموقع والأدوار الممنوحة لكل مستخدم.")}</p></div>
      <div className={styles.count}><strong>{users.length}</strong><span>{tr("حساب إداري")}</span></div>
    </header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}
    {canCreate && <form className={styles.createCard} onSubmit={createUser}>
      <div className={styles.cardTitle}><h3>{tr("إضافة مستخدم إداري")}</h3><span>NEW ADMIN USER</span></div>
      <div className={styles.fields}>
        <label>{tr("الاسم")}<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} /></label>
        <label>{tr("البريد الإلكتروني")}<input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} /></label>
        <label>{tr("كلمة مرور مؤقتة")}<input type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={14} maxLength={128} autoComplete="new-password" /><small>{tr("14 حرفًا على الأقل.")}</small></label>
        <label>{tr("نطاق الأسواق")}<select value={market} onChange={(e) => setMarket(e.target.value)}>{marketOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><small>{tr("لا ينطبق على Super Admin.")}</small></label>
      </div>
      <div className={styles.rolePicker}><strong>{tr("الأدوار الممنوحة")}</strong><div>{roles.map((role) => <label key={role.id}><input type="checkbox" checked={selectedRoles.includes(role.id)} onChange={(e) => setSelectedRoles((current) => e.target.checked ? [...current, role.id] : current.filter((id) => id !== role.id))} /><span>{role.name}</span></label>)}</div></div>
      <button className={styles.primary} disabled={saving || selectedRoles.length === 0}>{saving ? tr("جارٍ الحفظ...") : tr("إنشاء الحساب")}</button>
    </form>}
    <div className={styles.listCard}>
      <div className={styles.listHeader}><div><h3>{tr("حسابات الفريق")}</h3><p>{tr("إسناد الأدوار يتم عبر صلاحيات الخادم.")}</p></div><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr("بحث بالاسم أو البريد...")} /></div>
      {loading ? <p className={styles.empty}>{tr("جارٍ تحميل الحسابات...")}</p> : error ? <p className={styles.error}>{error}</p> : visibleUsers.length === 0 ? <p className={styles.empty}>{tr("لا توجد حسابات مطابقة.")}</p> : <div className={styles.tableWrap}><table><thead><tr><th>{tr("المستخدم")}</th><th>{tr("البريد الإلكتروني")}</th><th>{tr("الأدوار")}</th><th>{tr("الأسواق")}</th><th>{tr("تاريخ الإضافة")}</th><th>{tr("الحالة")}</th></tr></thead><tbody>{visibleUsers.map((user) => <tr key={user.id}><td><strong>{user.name}</strong></td><td dir="ltr">{user.email}</td><td><div className={styles.roleTags}>{user.roles.map((role) => <span key={role.id}>{role.name}</span>)}</div>{permissions.includes("users.assign_roles") && <details className={styles.roleEdit}><summary>{tr("تعديل الأدوار")}</summary><div>{roles.map((role) => <label key={role.id}><input type="checkbox" checked={user.roles.some((current) => current.id === role.id)} onChange={(e) => {
                      const next = e.target.checked ? [...user.roles.map((current) => current.id), role.id] : user.roles.filter((current) => current.id !== role.id).map((current) => current.id);
                      void changeRoles(user, next);
                    }} /><span>{role.name}</span></label>)}</div></details>}</td><td>{permissions.includes("users.update") ? <select aria-label={tr("أسواق {x}").replace("{x}", String(user.name))} value={user.markets?.length === 1 ? user.markets[0] : ""} onChange={(e) => void updateUser(user, { markets: e.target.value ? [e.target.value] : null }, tr("تم تحديث نطاق الأسواق."))}>{marketOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : marketOptions.find((option) => option.value === (user.markets?.length === 1 ? user.markets[0] : ""))?.label}</td><td>{new Date(user.created_at).toLocaleDateString("ar-EG")}</td><td>{user.disabled_at ? tr("معطل") : tr("نشط")}{permissions.includes("users.update") && <> · <button type="button" onClick={() => void toggleActive(user)}>{user.disabled_at ? tr("تفعيل") : tr("تعطيل")}</button></>}{user.mfa_enabled_at && permissions.includes("users.update") && <> · <button type="button" onClick={() => void updateUser(user, { reset_mfa: true }, tr("تمت إعادة ضبط التحقق بخطوتين وإنهاء الجلسات."))}>{tr("إعادة ضبط 2FA")}</button></>}</td></tr>)}</tbody></table></div>}
    </div>
  </section>;
}
