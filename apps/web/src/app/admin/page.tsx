import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import AdminDashboard from "./admin-dashboard";
import "./admin.css";

export const metadata: Metadata = {
  title: "Admin Dashboard | NDS Technology",
  description: "NDS Technology website administration workspace.",
  robots: { index: false, follow: false }
};

export default async function AdminPage() {
  const user = await getAdminSession();
  if (!user) redirect("/admin/login");
  if (!user.permissions.includes("pages.view") && !user.permissions.includes("leads.view") && !user.permissions.includes("content.view") && !user.permissions.includes("media.view")) notFound();

  return <AdminDashboard userName={user.name} permissions={user.permissions} />;
}
