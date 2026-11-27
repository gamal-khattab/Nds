import { getApiV1Url, getClientIpHeaders } from "@/lib/admin-session";

export async function POST(request: Request) {
  const endpoint = getApiV1Url("public/contact");
  if (!endpoint) return Response.json({ message: "Contact service is not configured." }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Invalid request body." }, { status: 400 });
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...getClientIpHeaders(request) },
      body: JSON.stringify(body),
      cache: "no-store"
    });
    const responseBody = await response.text();
    return new Response(responseBody, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" }
    });
  } catch {
    return Response.json({ message: "Contact service could not be reached." }, { status: 502 });
  }
}
