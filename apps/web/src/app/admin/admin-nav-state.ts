let pending: number | null = null;

/** Ask the dashboard to open a request (or close it with null). Survives until the leads section mounts. */
export function requestLead(id: number | null) {
  pending = id;
  window.dispatchEvent(new CustomEvent("nds-open-lead"));
}

export function takePendingLead(): number | null {
  const value = pending;
  pending = null;
  return value;
}
