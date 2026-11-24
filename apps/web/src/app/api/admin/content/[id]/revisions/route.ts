import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) return Response.json({ message: "Invalid content id." }, { status: 400 });
  return forwardAdminApi(`admin/content/${id}/revisions`);
}
