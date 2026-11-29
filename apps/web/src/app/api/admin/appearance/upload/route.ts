import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { saveMedia, sniffImage } from "@/lib/appearance-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX = 8 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const user = await getAdminSession();
  if (!user) return NextResponse.json({ message: "Unauthenticated." }, { status: 401 });
  if (!user.permissions.includes("settings.manage")) return NextResponse.json({ message: "Forbidden." }, { status: 403 });

  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ message: "Invalid form." }, { status: 400 }); }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ message: "File required." }, { status: 422 });
  if (file.size > MAX) return NextResponse.json({ message: "File too large." }, { status: 413 });

  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniffImage(buf);
  if (!kind) return NextResponse.json({ message: "Only JPG, PNG or WebP." }, { status: 415 });
  return NextResponse.json({ src: await saveMedia(buf, kind) });
}
