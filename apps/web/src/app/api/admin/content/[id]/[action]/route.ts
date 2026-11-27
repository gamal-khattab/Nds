import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

const allowedActions = new Set(["submit-review", "approve", "publish", "schedule", "create-draft", "return-to-draft", "unschedule", "archive", "unarchive"]);
type RouteContext = { params: Promise<{ id: string; action: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const { id, action } = await context.params;
  if (!/^\d+$/.test(id) || !allowedActions.has(action)) {
    return Response.json({ message: "Unsupported content workflow action." }, { status: 400 });
  }
  if (action === "schedule") {
    let body: unknown;
    try { body = await request.json(); }
    catch { return Response.json({ message: "Invalid schedule request." }, { status: 400 }); }
    return forwardAdminApi(`admin/content/${id}/${action}`, "POST", body);
  }
  return forwardAdminApi(`admin/content/${id}/${action}`, "POST");
}
