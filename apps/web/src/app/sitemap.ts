import type { MetadataRoute } from "next";

// The site URL and published content are only known at runtime, not while the image is built.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  const apiBase = process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base || !apiBase) return [];

  const normalized = apiBase.replace(/\/+$/, "");
  const endpoint = normalized.endsWith("/api/v1")
    ? normalized + "/public/sitemap"
    : normalized.endsWith("/api")
      ? normalized + "/v1/public/sitemap"
      : normalized + "/api/v1/public/sitemap";

  try {
    const response = await fetch(endpoint, { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!response.ok) return [];
    const payload = await response.json() as { data?: Array<{ path: string; last_modified?: string | null }> };
    return (payload.data ?? []).map((item) => ({
      url: base + item.path,
      lastModified: item.last_modified ? new Date(item.last_modified) : undefined
    }));
  } catch {
    return [];
  }
}
