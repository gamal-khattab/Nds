import { NextRequest, NextResponse } from "next/server";

const supportedMarkets = new Set(["sa", "eg"]);
const supportedLocales = new Set(["ar", "en"]);

export function middleware(request: NextRequest) {
  const segments = request.nextUrl.pathname.split("/");
  const market = segments[1];
  const locale = segments[2];
  const requestHeaders = new Headers(request.headers);

  if (supportedMarkets.has(market) && supportedLocales.has(locale)) {
    requestHeaders.set("x-nds-market", market);
    requestHeaders.set("x-nds-locale", locale);
  } else {
    requestHeaders.set("x-nds-market", "sa");
    requestHeaders.set("x-nds-locale", "en");
  }

  return NextResponse.next({
    request: { headers: requestHeaders }
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
