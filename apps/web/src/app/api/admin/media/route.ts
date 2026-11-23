import { NextRequest } from "next/server";
import { forwardAdminApi, forwardAdminUpload } from "@/lib/admin-session";

export async function GET() {
  return forwardAdminApi("admin/media");
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  if (!(formData.get("file") instanceof File)) {
    return Response.json({ message: "Choose a valid file to upload." }, { status: 422 });
  }
  return forwardAdminUpload("admin/media", formData);
}
