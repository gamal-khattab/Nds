import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) return Response.json({ message: "Invalid page id." }, { status: 400 });
  return forwardAdminApi(`admin/pages/${id}`);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) return Response.json({ message: "Invalid page id." }, { status: 400 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Invalid request body." }, { status: 400 });
  }
  return forwardAdminApi(`admin/pages/${id}`, "PATCH", body);
}
