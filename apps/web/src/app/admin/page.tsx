import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getAdminSession } from "@/lib/admin-session";
import AdminDashboard from "./admin-dashboard";
import AdminFx from "./admin-fx";
import "./admin.css";
import "./admin-3d.css";

export const metadata: Metadata = {
  title: "Admin Dashboard | NDS Technology",
  description: "NDS Technology website administration workspace.",
  robots: { index: false, follow: false }
};

export default async function AdminPage() {
  const user = await getAdminSession();
  if (!user) redirect("/admin/login");
  if (!["pages.view", "leads.view", "content.view", "media.view", "users.view", "seo.view", "settings.view", "activity.view"].some((permission) => user.permissions.includes(permission))) notFound();

  const initialLocale = (await cookies()).get("nds_admin_locale")?.value === "en" ? "en" : "ar";
  return <><AdminDashboard userName={user.name} permissions={user.permissions} initialLocale={initialLocale} /><AdminFx /></>;
}
