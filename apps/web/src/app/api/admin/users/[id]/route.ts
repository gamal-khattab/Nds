import { forwardAdminApi } from "@/lib/admin-session";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9]+$/.test(id)) return Response.json({ message: "Invalid user ID." }, { status: 400 });
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ message: "Invalid request body." }, { status: 400 }); }
  return forwardAdminApi(`admin/users/${id}`, "PATCH", body);
}
