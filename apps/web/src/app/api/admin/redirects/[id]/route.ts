import { forwardAdminApi } from "@/lib/admin-session";

type RouteContext = { params: Promise<{ id: string }> };

async function getId(context: RouteContext): Promise<string | null> {
  const { id } = await context.params;
  return /^[0-9]+$/.test(id) ? id : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const id = await getId(context);
  if (!id) return Response.json({ message: "Invalid redirect ID." }, { status: 400 });
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ message: "Invalid request body." }, { status: 400 }); }
  return forwardAdminApi("admin/redirects/" + id, "PATCH", body);
}

export async function DELETE(_request: Request, context: RouteContext) {
  const id = await getId(context);
  if (!id) return Response.json({ message: "Invalid redirect ID." }, { status: 400 });
  return forwardAdminApi("admin/redirects/" + id, "DELETE");
}
