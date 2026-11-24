import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.toString();
  return forwardAdminApi("admin/settings" + (query ? "?" + query : ""));
}

export async function PUT(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ message: "Invalid request body." }, { status: 400 }); }
  return forwardAdminApi("admin/settings", "PUT", body);
}
