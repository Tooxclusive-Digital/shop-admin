/**
 * A person's colour for their initials: the same person always gets the
 * same one, anywhere (deal cards, a deal's people, Follow-ups, the
 * account menu), so a board or list of owners can be read at a glance.
 * Keyed by name, which every one of those places has.
 *
 * Soft tints with strong text, written out in full so Tailwind keeps
 * them; each has its dark-theme pair.
 */
const TONES = [
  "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200",
  "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200",
  "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200",
  "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200",
  "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-200",
];

export function personTone(name: string | null | undefined): string {
  const key = String(name ?? "")
    .trim()
    .toLowerCase();
  if (!key) return "bg-secondary text-foreground";
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return TONES[hash % TONES.length];
}
