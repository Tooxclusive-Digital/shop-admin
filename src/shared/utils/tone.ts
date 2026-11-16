/**
 * A steady colour for anything known by name: a person, an expense
 * category, a location. The same name always gets the same colour, on
 * every page. Soft tints with strong text for chips and initials, and a
 * solid version for small dots, written out in full so Tailwind keeps
 * them; each has its dark-theme pair.
 */
const SOFT = [
  "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200",
  "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200",
  "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200",
  "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200",
  "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-200",
];

const SOLID = [
  "bg-sky-500",
  "bg-violet-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-orange-500",
];

function indexFor(name: string | null | undefined): number | null {
  const key = String(name ?? "")
    .trim()
    .toLowerCase();
  if (!key) return null;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return hash % SOFT.length;
}

/** Background and text classes for a chip or initials. */
export function softTone(name: string | null | undefined): string {
  const i = indexFor(name);
  return i === null ? "bg-secondary text-foreground" : SOFT[i];
}

/** A background class for a small dot of the same colour. */
export function dotTone(name: string | null | undefined): string {
  const i = indexFor(name);
  return i === null ? "bg-muted-foreground/40" : SOLID[i];
}
