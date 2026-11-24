import { NextRequest, NextResponse } from "next/server";

const supportedMarkets = new Set(["sa", "eg"]);
const supportedLocales = new Set(["ar", "en"]);

function getRedirectEndpoint(): string | null {
  const configuredBase = process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!configuredBase) return null;

  const base = configuredBase.replace(/\/+$/, "");
  if (base.endsWith("/api/v1")) return base + "/public/redirect";
  if (base.endsWith("/api")) return base + "/v1/public/redirect";
  return base + "/api/v1/public/redirect";
}

export async function middleware(request: NextRequest) {
  const segments = request.nextUrl.pathname.split("/");
  const market = segments[1];
  const locale = segments[2];

  if (supportedMarkets.has(market) && supportedLocales.has(locale)) {
    const endpoint = getRedirectEndpoint();
    if (endpoint) {
      try {
        const url = new URL(endpoint);
        url.searchParams.set("path", request.nextUrl.pathname);
        const response = await fetch(url, {
          headers: { Accept: "application/json" },
          cache: "no-store"
        });

        if (response.ok) {
          const payload = await response.json() as {
            data?: { destination?: string; status_code?: number };
          };
          const destination = payload.data?.destination;
          const status = payload.data?.status_code === 302 ? 302 : 301;
          if (destination) {
            return NextResponse.redirect(new URL(destination, request.url), status);
          }
        }
      } catch {
        // Keep the website available if the redirect service is temporarily unavailable.
      }
    }
  }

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
