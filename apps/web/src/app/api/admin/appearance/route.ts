import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import { readAppearance, writeAppearance } from "@/lib/appearance-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getAdminSession();
  if (!user) return NextResponse.json({ message: "Unauthenticated." }, { status: 401 });
  const manage = user.permissions.includes("settings.manage");
  if (!manage && !user.permissions.includes("settings.view")) return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  return NextResponse.json({ data: await readAppearance(), canManage: manage }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: NextRequest) {
  const user = await getAdminSession();
  if (!user) return NextResponse.json({ message: "Unauthenticated." }, { status: 401 });
  if (!user.permissions.includes("settings.manage")) return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) return NextResponse.json({ message: "JSON required." }, { status: 415 });

  let body: { markets?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid request body." }, { status: 400 }); }

  const data = await writeAppearance(body?.markets, user.name);
  revalidatePath("/", "layout");
  return NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });
}
