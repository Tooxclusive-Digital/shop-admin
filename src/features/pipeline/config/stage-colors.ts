import type { Stage, StageType } from "../types/pipeline.type";

// Open stages take these in pipeline order; the others always have their
// own, so won reads green and lost reads red on every board. Mid-tone
// (500) hues, which hold up on the light and the dark theme alike.
const OPEN_COLORS = [
  "bg-sky-500",
  "bg-violet-500",
  "bg-teal-500",
  "bg-indigo-500",
  "bg-pink-500",
  "bg-orange-500",
  "bg-cyan-500",
  "bg-lime-500",
];

const TYPE_COLORS: Record<Exclude<StageType, "open">, string> = {
  on_hold: "bg-amber-500",
  won: "bg-emerald-500",
  lost: "bg-rose-500",
};

export const ARCHIVED_COLOR = "bg-slate-400";

/** Colours for stages in order, by their kinds alone (a template's). */
export function colorsInOrder(types: StageType[]): string[] {
  let open = 0;
  return types.map((t) =>
    t === "open" ? OPEN_COLORS[open++ % OPEN_COLORS.length] : TYPE_COLORS[t],
  );
}

/** Each stage's colour, as a background class, by stage id. */
export function stageColors(
  stages: Pick<Stage, "id" | "type">[],
): Map<string, string> {
  const out = new Map<string, string>();
  let open = 0;
  for (const s of stages) {
    out.set(
      s.id,
      s.type === "open"
        ? OPEN_COLORS[open++ % OPEN_COLORS.length]
        : TYPE_COLORS[s.type],
    );
  }
  return out;
}

/**
 * One stage's colour without its pipeline's stages to hand, as on the
 * Follow-ups list, where each row can come from a different pipeline:
 * the server says where it sits among its pipeline's open stages.
 */
export function stageColor(type: StageType, openRank: number): string {
  return type === "open"
    ? OPEN_COLORS[openRank % OPEN_COLORS.length]
    : TYPE_COLORS[type];
}

/**
 * A stage's colour filled in on the deal page's stage bar: the stage the
 * deal is at solid, a shade darker so white text reads, and the stages it
 * has passed lightly tinted in the same hue, so the bar fills up to where
 * the deal is in the colour its column has on the board.
 */
const FILLS: Record<string, { current: string; passed: string }> = {
  "bg-sky-500": {
    current: "bg-sky-700 text-white",
    passed: "bg-sky-500/15 text-sky-800 dark:text-sky-200",
  },
  "bg-violet-500": {
    current: "bg-violet-600 text-white",
    passed: "bg-violet-500/15 text-violet-800 dark:text-violet-200",
  },
  "bg-teal-500": {
    current: "bg-teal-700 text-white",
    passed: "bg-teal-500/15 text-teal-800 dark:text-teal-200",
  },
  "bg-indigo-500": {
    current: "bg-indigo-600 text-white",
    passed: "bg-indigo-500/15 text-indigo-800 dark:text-indigo-200",
  },
  "bg-pink-500": {
    current: "bg-pink-600 text-white",
    passed: "bg-pink-500/15 text-pink-800 dark:text-pink-200",
  },
  "bg-orange-500": {
    current: "bg-orange-700 text-white",
    passed: "bg-orange-500/15 text-orange-800 dark:text-orange-200",
  },
  "bg-cyan-500": {
    current: "bg-cyan-700 text-white",
    passed: "bg-cyan-500/15 text-cyan-800 dark:text-cyan-200",
  },
  "bg-lime-500": {
    current: "bg-lime-700 text-white",
    passed: "bg-lime-500/15 text-lime-800 dark:text-lime-200",
  },
  "bg-amber-500": {
    current: "bg-amber-700 text-white",
    passed: "bg-amber-500/15 text-amber-800 dark:text-amber-200",
  },
  "bg-emerald-500": {
    current: "bg-emerald-700 text-white",
    passed: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200",
  },
  "bg-rose-500": {
    current: "bg-rose-600 text-white",
    passed: "bg-rose-500/15 text-rose-800 dark:text-rose-200",
  },
};

export function stageFill(color: string | undefined) {
  return (
    (color ? FILLS[color] : undefined) ?? {
      current: "bg-primary text-primary-foreground",
      passed: "bg-primary/10 text-primary",
    }
  );
}

/** A stage's colour as a card's top edge, e.g. a deal's next step. */
const EDGES: Record<string, string> = {
  "bg-sky-500": "border-t-sky-500",
  "bg-violet-500": "border-t-violet-500",
  "bg-teal-500": "border-t-teal-500",
  "bg-indigo-500": "border-t-indigo-500",
  "bg-pink-500": "border-t-pink-500",
  "bg-orange-500": "border-t-orange-500",
  "bg-cyan-500": "border-t-cyan-500",
  "bg-lime-500": "border-t-lime-500",
  "bg-amber-500": "border-t-amber-500",
  "bg-emerald-500": "border-t-emerald-500",
  "bg-rose-500": "border-t-rose-500",
  "bg-slate-400": "border-t-slate-400",
};

export function stageEdge(color: string | undefined) {
  return `border-t-[3px] ${(color && EDGES[color]) ?? "border-t-primary"}`;
}
