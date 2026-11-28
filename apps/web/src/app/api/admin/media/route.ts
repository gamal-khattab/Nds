import { NextRequest } from "next/server";
import { forwardAdminApi, forwardAdminUpload } from "@/lib/admin-session";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.toString();
  return forwardAdminApi(`admin/media${query ? `?${query}` : ""}`);
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  if (!(formData.get("file") instanceof File)) {
    return Response.json({ message: "Choose a valid file to upload." }, { status: 422 });
  }
  return forwardAdminUpload("admin/media", formData);
}
