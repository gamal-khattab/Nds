import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, getApiV1Url, getClientIpHeaders } from "@/lib/admin-session";

export async function POST(request: NextRequest) {
  const endpoint = getApiV1Url("auth/login");
  if (!endpoint) {
    return NextResponse.json({ message: "API service is not configured." }, { status: 503 });
  }

  let credentials: { email?: string; password?: string; otp?: string };
  try {
    credentials = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  if (
    typeof credentials.email !== "string" ||
    typeof credentials.password !== "string" ||
    !credentials.email.trim() ||
    !credentials.password
  ) {
    return NextResponse.json({ message: "أدخل البريد الإلكتروني وكلمة المرور." }, { status: 422 });
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...getClientIpHeaders(request) },
      body: JSON.stringify({ ...credentials, device_name: "nds-admin-web" }),
      cache: "no-store"
    });
    const payload = await response.json();

    if (response.status === 422 && payload.mfa_required) {
      return NextResponse.json(
        {
          mfaRequired: true,
          message: payload.errors?.otp ? "رمز التحقق غير صحيح." : "أدخل رمز التحقق من تطبيق المصادقة."
        },
        { status: 401 }
      );
    }

    if (!response.ok || typeof payload.access_token !== "string") {
      return NextResponse.json(
        { message: response.status === 422 ? "بيانات الدخول غير صحيحة." : "تعذر تسجيل الدخول حاليًا." },
        { status: response.status === 422 ? 401 : response.status }
      );
    }

    const result = NextResponse.json({ user: payload.user });
    result.cookies.set({
      name: ADMIN_SESSION_COOKIE,
      value: payload.access_token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60
    });
    return result;
  } catch {
    return NextResponse.json({ message: "تعذر الاتصال بخدمة تسجيل الدخول." }, { status: 502 });
  }
}
