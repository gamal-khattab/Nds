import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getAdminSession } from "@/lib/admin-session";
import LeadDetail from "./lead-detail";
import "../../admin.css";
import "../../admin-3d.css";
import "../../admin-nav.css";
import "../../admin-pro.css";
import "../../admin-leads.css";

export const metadata: Metadata = {
  title: "Request | NDS Technology",
  robots: { index: false, follow: false }
};

const prefsScript = 'try{if(localStorage.getItem("nds_admin_theme")==="dark")document.documentElement.setAttribute("data-admin-theme","dark")}catch(e){}';

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const user = await getAdminSession();
  if (!user) redirect("/admin/login");
  if (!user.permissions.includes("leads.view")) notFound();
  const locale = (await cookies()).get("nds_admin_locale")?.value === "en" ? "en" : "ar";
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: prefsScript }} />
      <LeadDetail id={id} locale={locale} canManage={user.permissions.includes("leads.manage")} />
    </>
  );
}
