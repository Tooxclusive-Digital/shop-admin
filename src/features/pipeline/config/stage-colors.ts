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
