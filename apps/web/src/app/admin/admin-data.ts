export type OverviewData = {
  pages: { total: number; draft: number; in_review: number; approved: number; published: number; scheduled: number } | null;
  content: { total: number; draft: number; in_review: number; approved: number; published: number; scheduled: number } | null;
  leads: { total: number; new: number } | null;
  media: { total: number } | null;
  users: { total: number } | null;
  translation_completion: number;
  pending_review: number;
  scheduled: Array<{ id: string; kind: string; title: string; publish_at: string | null; status: string }>;
  activity: Array<{ id: number; description: string; actor: string; action: string; created_at: string | null }>;
};

export type LeadRow = {
  id?: number | string;
  name?: string;
  email?: string;
  company?: string | null;
  phone?: string | null;
  status?: string;
  market?: string;
  service_interest?: string | null;
  created_at?: string;
};

let cache: { at: number; data: OverviewData } | null = null;
let inflight: Promise<OverviewData> | null = null;

/** One shared request for the header bell, the search and the dashboard (15s cache). */
export async function loadOverview(force = false): Promise<OverviewData> {
  if (!force && cache && Date.now() - cache.at < 15000) return cache.data;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const response = await fetch("/api/admin/dashboard/overview", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "overview");
      cache = { at: Date.now(), data: payload.data as OverviewData };
      return cache.data;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** Accepts [..], {data:[..]} and {data:{data:[..]}} (Laravel pagination). */
export function extractRows<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  const d = (payload as { data?: unknown } | null)?.data;
  if (Array.isArray(d)) return d as T[];
  const dd = (d as { data?: unknown } | null | undefined)?.data;
  return Array.isArray(dd) ? (dd as T[]) : [];
}

export async function loadLeads(): Promise<LeadRow[]> {
  try {
    const response = await fetch("/api/admin/leads?per_page=100", { cache: "no-store" });
    if (!response.ok) return [];
    return extractRows<LeadRow>(await response.json());
  } catch {
    return [];
  }
}
