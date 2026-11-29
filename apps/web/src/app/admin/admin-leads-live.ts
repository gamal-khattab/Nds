import { useEffect, useSyncExternalStore } from "react";
import { extractRows, type LeadRow } from "./admin-data";

export type LeadStatus = "new" | "contacted" | "qualified" | "converted" | "closed";
export const LEAD_STATUSES: LeadStatus[] = ["new", "contacted", "qualified", "converted", "closed"];

export type Lead = LeadRow & {
  id: number; name: string; email: string; phone?: string | null; company?: string | null;
  market: "sa" | "eg"; locale: "ar" | "en"; service_interest?: string | null; message: string;
  status: LeadStatus; created_at: string; source?: string | null; consent_at?: string | null;
  assignee?: { id: number; name: string; email: string } | null;
};

export type LeadsSnapshot = { leads: Lead[]; total: number; loaded: boolean; error: boolean };

const EMPTY: LeadsSnapshot = { leads: [], total: 0, loaded: false, error: false };
let snap: LeadsSnapshot = EMPTY;
const subs = new Set<() => void>();
let timer: number | undefined;
let seen: Set<number> | null = null;
let busy = false;

function emit(next: LeadsSnapshot) {
  snap = next;
  subs.forEach((fn) => fn());
}

/** One request shared by the list, the overview and the toast. Announces ids it has not seen before. */
export async function refreshLeads(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    const response = await fetch("/api/admin/leads?per_page=100", { cache: "no-store" });
    if (!response.ok) {
      emit({ ...snap, loaded: true, error: response.status !== 403 });
      return;
    }
    const payload = await response.json();
    const rows = extractRows<Lead>(payload);
    const total = typeof payload?.total === "number" ? payload.total : rows.length;
    const known = seen;
    if (known) {
      const fresh = rows.filter((row) => !known.has(row.id));
      if (fresh.length) window.dispatchEvent(new CustomEvent("nds-new-leads", { detail: fresh }));
    }
    seen = new Set(rows.map((row) => row.id));
    emit({ leads: rows, total, loaded: true, error: false });
  } catch {
    emit({ ...snap, loaded: true, error: true });
  } finally {
    busy = false;
  }
}

export function patchLead(lead: Lead) {
  emit({ ...snap, leads: snap.leads.map((row) => (row.id === lead.id ? lead : row)) });
}

function onVisible() {
  if (!document.hidden) void refreshLeads();
}

function start() {
  void refreshLeads();
  timer = window.setInterval(() => { if (!document.hidden) void refreshLeads(); }, 8000);
  document.addEventListener("visibilitychange", onVisible);
}

function stop() {
  if (timer) window.clearInterval(timer);
  timer = undefined;
  document.removeEventListener("visibilitychange", onVisible);
}

export function subscribeLeads(fn: () => void): () => void {
  subs.add(fn);
  if (subs.size === 1) start();
  return () => {
    subs.delete(fn);
    if (subs.size === 0) stop();
  };
}

export function useLeads(): LeadsSnapshot {
  return useSyncExternalStore(subscribeLeads, () => snap, () => EMPTY);
}

/** Keeps polling alive without reading the data (used by the toast). */
export function useLeadsPolling() {
  useEffect(() => subscribeLeads(() => undefined), []);
}

const LABELS: Record<string, "solutions" | "sectors" | "sizes"> = {
  "الحلول المطلوبة": "solutions", Solutions: "solutions",
  "القطاع": "sectors", Sector: "sectors",
  "عدد الموظفين": "sizes", "Company size": "sizes"
};

/** The proposal form writes "Label: a, b" lines, a blank line, then the free message. */
export function parseLead(lead: Pick<Lead, "message" | "service_interest">) {
  const out = { solutions: [] as string[], sectors: [] as string[], sizes: [] as string[], body: "" };
  const lines = (lead.message ?? "").split("\n");
  let i = 0;
  for (; i < lines.length; i++) {
    const m = lines[i].match(/^([^:]+):\s*(.*)$/);
    const key = m ? LABELS[m[1].trim()] : undefined;
    if (!m || !key) break;
    out[key] = m[2].split(/،\s*|,\s*/).map((s) => s.trim()).filter(Boolean);
  }
  out.body = lines.slice(i).join("\n").trim();
  if (!out.solutions.length && lead.service_interest) {
    out.solutions = lead.service_interest.split(/\s·\s|،\s*|,\s*/).map((s) => s.trim()).filter(Boolean);
  }
  return out;
}
