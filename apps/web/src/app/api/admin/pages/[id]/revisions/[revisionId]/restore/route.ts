import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

type RouteContext = { params: Promise<{ id: string; revisionId: string }> };

export async function POST(_request: NextRequest, context: RouteContext) {
  const { id, revisionId } = await context.params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(revisionId)) {
    return Response.json({ message: "Invalid page or revision id." }, { status: 400 });
  }
  return forwardAdminApi("admin/pages/" + id + "/revisions/" + revisionId + "/restore", "POST");
}
