import { FEEDS, SOURCES, type SourceKey } from "../config/automation-copy";
import type { RuleKey } from "../types/automations.type";

/** A row on the board, as far as drawing it goes. */
export type RowState = { key: RuleKey; on: boolean; waiting: boolean };

const GUTTER = 36;
const GUTTER_PHONE = 16;
const MAX_WIDTH = 1240;
/** Narrower than this and it's one wire down the side, as on a phone. */
const RAIL_BELOW = 670;
const TIGHT_BELOW = 860;

const clamp = (n: number, low: number, high: number) =>
  Math.max(low, Math.min(high, n));

const dot = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0`;

/**
 * Where everything on the board sits, and the wires between: what it
 * watches on the left, SalesCenta AI in the middle, the automations, and
 * what each last did. Worked out from the room there is, so the same
 * drawing fits a laptop, a small window and a phone.
 */
export function boardGeometry(
  stageWidth: number,
  room: number,
  rows: RowState[],
) {
  // Only what feeds something on this person's board.
  const sources = SOURCES.filter((s) =>
    rows.some((r) => FEEDS[s.key].includes(r.key)),
  );
  const gutter = stageWidth < 760 ? GUTTER_PHONE : GUTTER;
  const width = Math.min(stageWidth - gutter * 2, MAX_WIDTH);
  const rail = width < RAIL_BELOW;
  const tight = !rail && width < TIGHT_BELOW;

  const sourceW = tight ? 26 : 122;
  const slabW = rail ? 14 : 46;
  const nodeW = tight ? 226 : 250;
  const resultMin = tight ? 312 : 330;
  // What's left over goes into the wires.
  const free = clamp(width - sourceW - slabW - nodeW - resultMin, 60, 420);
  const slabX = rail ? 0 : sourceW + Math.round(free * 0.3);
  const nodeX = rail ? 32 : slabX + slabW + Math.round(free * 0.3);
  const boxW = rail ? width - 32 : nodeW;
  const nodeEnd = nodeX + boxW;
  const resultX = nodeEnd + Math.round(free * 0.4);

  const gap = clamp(Math.floor((room - 16) / Math.max(rows.length, 1)), 46, 74);
  const at = {} as Record<RuleKey, { top: number; height: number; y: number }>;
  let y = rail ? 12 : 8;
  for (const row of rows) {
    const height = !rail ? gap : !row.on ? 54 : row.waiting ? 102 : 78;
    at[row.key] = { top: y, height, y: rail ? y + 24 : y + height / 2 };
    y += height;
  }
  // Few enough rows (a salesperson's) and the wires still need their room.
  y = Math.max(y, rail ? 60 : 300);
  const height = y + (rail ? 12 : 8);
  const slabTop = rail ? 0 : 8;
  const slabH = height - (rail ? 8 : 16);
  const slabMid = slabX + slabW / 2;

  const sourceY = (i: number) => slabTop + (slabH / sources.length) * (i + 0.5);
  const inWire = (i: number) =>
    `M${sourceW - (tight ? 0 : 8)} ${sourceY(i)}H${slabX}`;
  const outWire = (key: RuleKey) => `M${slabX + slabW} ${at[key].y}H${nodeX}`;
  const resultWire = (key: RuleKey) => `M${nodeEnd} ${at[key].y}H${resultX}`;

  const feeds = (key: SourceKey) =>
    rows.some((r) => r.on && FEEDS[key].includes(r.key));

  const wires = {
    in: "",
    inOff: "",
    out: "",
    off: "",
    hot: "",
    dots: "",
    hotDots: "",
    pins: "",
  };
  if (!rail) {
    sources.forEach((s, i) => {
      if (feeds(s.key)) wires.in += inWire(i);
      else wires.inOff += inWire(i);
      wires.pins += `M${slabX - 5} ${sourceY(i) - 3}h6v6h-6z`;
    });
  }
  for (const row of rows) {
    if (!row.on) {
      wires.off += outWire(row.key);
    } else {
      wires.out += outWire(row.key);
      if (!rail) {
        if (row.waiting) {
          wires.hot += resultWire(row.key);
          wires.hotDots += dot(resultX, at[row.key].y, 5);
        } else {
          wires.out += resultWire(row.key);
          wires.dots += dot(resultX, at[row.key].y, 4);
        }
      }
    }
    if (!rail) {
      wires.pins += `M${slabX + slabW - 1} ${at[row.key].y - 3}h6v6h-6z`;
    }
  }

  /** The light's way in: from what it saw to the automation that acted. */
  const pathInto = (source: SourceKey, key: RuleKey) => {
    const to = at[key].y;
    if (rail) return `M${slabMid} ${slabTop + 6}V${to - 8}q0 8 8 8H${nodeX}`;
    const i = sources.findIndex((s) => s.key === source);
    const from = sourceY(i);
    const down = to > from ? 1 : -1;
    const r = Math.min(9, Math.abs(to - from) / 2);
    return `${inWire(i).split("H")[0]}H${slabMid - r}q${r} 0 ${r} ${r * down}V${to - r * down}q0 ${r * down} ${r} ${r * down}H${nodeX}`;
  };

  return {
    gutter,
    width,
    rail,
    tight,
    height,
    slab: { x: slabX, top: slabTop, width: slabW, height: slabH, mid: slabMid },
    node: { x: nodeX, width: boxW },
    resultX,
    at,
    sources,
    sourceY,
    feeds,
    wires,
    pathInto,
    resultWire: (key: RuleKey) => (rail ? "" : resultWire(key)),
  };
}

export type BoardGeometry = ReturnType<typeof boardGeometry>;
