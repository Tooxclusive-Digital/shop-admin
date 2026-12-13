/** "4 min", "2 h", "3 days": how long something has been waiting. */
export function sinceLabel(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return null;
  const ms = now - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? "" : "s"}`;
}

export function formatWhen(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
}

export const plural = (n: number, word: string) =>
  `${n} ${word}${n === 1 ? "" : "s"}`;

/** A map search for the address: opens the phone's maps app. */
export function mapsUrl(address: string | null | undefined) {
  if (!address) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/** How a delivered order was confirmed, for "Checked by". */
export function confirmedBy(d: {
  verifiedBy: "code" | "fallback" | "photo" | "tap" | "customer" | null;
  receiverName: string | null;
}) {
  const by = d.receiverName ? `, received by ${d.receiverName}` : "";
  switch (d.verifiedBy) {
    case "code":
      return "The customer's code";
    case "fallback":
      return `Photo, received by ${d.receiverName ?? "—"}`;
    case "photo":
      return `Photo${by}`;
    case "customer":
      return "The customer, on the store's site";
    default:
      return `Marked delivered${by}`;
  }
}

/** A rider's key in a filter: their id, or the name the office gave. */
export function riderKey(r: { id: string | null; name: string | null }) {
  return r.id ?? `named:${r.name ?? ""}`;
}
