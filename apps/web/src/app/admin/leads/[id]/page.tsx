import { notFound, redirect } from "next/navigation";

/** The request now opens inside the dashboard; old links keep working. */
export default async function LeadRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  redirect(`/admin#leads/${id}`);
}
