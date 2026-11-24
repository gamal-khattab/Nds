import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

const allowedActions = new Set(["submit-review", "approve", "publish", "archive", "create-draft"]);

type RouteContext = { params: Promise<{ id: string; action: string }> };

export async function POST(_request: NextRequest, context: RouteContext) {
  const { id, action } = await context.params;
  if (!/^\d+$/.test(id) || !allowedActions.has(action)) {
    return Response.json({ message: "Unsupported page workflow action." }, { status: 400 });
  }
  return forwardAdminApi(`admin/pages/${id}/${action}`, "POST");
}
