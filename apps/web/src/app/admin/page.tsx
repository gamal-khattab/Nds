import { notFound } from "next/navigation";
import AdminDashboard from "./admin-dashboard";
import "./admin.css";

export const metadata = {
  title: "Admin Dashboard | NDS Technology",
  description: "NDS Technology website administration workspace."
};

export default function AdminPage() {
  // Keep the unauthenticated UI prototype out of production until server-side auth is implemented.
  if (process.env.NODE_ENV === "production") notFound();
  return <AdminDashboard />;
}
