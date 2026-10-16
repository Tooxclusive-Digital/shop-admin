import type { ActivityType } from "../types/pipeline.type";

/**
 * One colour per way of reaching a customer, the same wherever it shows:
 * the timeline's icons, the log tabs, the customer's WhatsApp and Call
 * buttons. WhatsApp keeps its own green so it's known at a glance; the
 * rest are mid-tone hues that hold on the light and the dark theme.
 */
export type Tone = {
  /** The icon's colour. */
  icon: string;
  /** A round tile behind the icon: a faint wash and a matching ring. */
  tile: string;
  /** A hover wash, for a button in that colour. */
  hover: string;
};

const tone = (icon: string, tile: string, hover: string): Tone => ({
  icon,
  tile,
  hover,
});

export const TONES = {
  whatsapp: tone(
    "text-[#1DA851] dark:text-[#25D366]",
    "border-[#25D366]/30 bg-[#25D366]/10",
    "hover:border-[#25D366]/40 hover:bg-[#25D366]/10",
  ),
  call: tone(
    "text-sky-600 dark:text-sky-400",
    "border-sky-500/25 bg-sky-500/10",
    "hover:border-sky-500/35 hover:bg-sky-500/10",
  ),
  instagram: tone(
    "text-pink-600 dark:text-pink-400",
    "border-pink-500/25 bg-pink-500/10",
    "hover:border-pink-500/35 hover:bg-pink-500/10",
  ),
  email: tone(
    "text-violet-600 dark:text-violet-400",
    "border-violet-500/25 bg-violet-500/10",
    "hover:border-violet-500/35 hover:bg-violet-500/10",
  ),
  visit: tone(
    "text-orange-600 dark:text-orange-400",
    "border-orange-500/25 bg-orange-500/10",
    "hover:border-orange-500/35 hover:bg-orange-500/10",
  ),
  note: tone(
    "text-yellow-600 dark:text-yellow-400",
    "border-yellow-500/30 bg-yellow-500/10",
    "hover:border-yellow-500/40 hover:bg-yellow-500/10",
  ),
  follow_up: tone(
    "text-primary",
    "border-primary/25 bg-primary/10",
    "hover:border-primary/35 hover:bg-primary/10",
  ),
  done: tone(
    "text-emerald-600 dark:text-emerald-400",
    "border-emerald-500/25 bg-emerald-500/10",
    "hover:border-emerald-500/35 hover:bg-emerald-500/10",
  ),
  website: tone(
    "text-cyan-600 dark:text-cyan-400",
    "border-cyan-500/25 bg-cyan-500/10",
    "hover:border-cyan-500/35 hover:bg-cyan-500/10",
  ),
} satisfies Record<string, Tone>;

/** An activity's tone, when its kind has one. */
export function activityTone(
  type: ActivityType,
  opts: { done?: boolean; website?: boolean } = {},
): Tone | null {
  if (opts.website) return TONES.website;
  if (type === "follow_up") return opts.done ? TONES.done : TONES.follow_up;
  return type in TONES ? TONES[type as keyof typeof TONES] : null;
}
