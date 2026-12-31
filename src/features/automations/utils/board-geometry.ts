import { SIDES } from "../config/automation-copy";
import type { RuleKey } from "../types/automations.type";

/** A card on the board, as far as laying it out goes. */
export type CardState = { key: RuleKey; on: boolean };

/** Narrower than this and it's one column, with one line down its side. */
const RAIL_BELOW = 880;
const GAP = 12;
/** An automation that's off folds down to its name. */
const OFF_HEIGHT = 50;
/** On a phone: where the line runs, and where the cards start. */
const LANE = 14;
const CARDS_AT = 28;

const clamp = (n: number, low: number, high: number) =>
  Math.max(low, Math.min(high, n));
const round = (n: number) => Math.round(n * 10) / 10;

type Point = [x: number, y: number];

const circle = ([x, y]: Point, r: number) =>
  `M${round(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0`;

/** Deals and customers on the left, the shop on the right. Somebody who
 *  only sees a few gets them split evenly instead. */
function twoSides(cards: CardState[]): [CardState[], CardState[]] {
  const [left, right] = SIDES.map((side) =>
    side.flatMap((key) => cards.find((c) => c.key === key) ?? []),
  );
  if (Math.abs(left.length - right.length) < 2) return [left, right];
  const all = [...left, ...right];
  const half = Math.ceil(all.length / 2);
  return [all.slice(0, half), all.slice(half)];
}

/**
 * Where everything on the board sits: SalesCenta AI in the middle, a card
 * for each automation on both sides, and the lines that meet at one point
 * on each side of it. Worked out from the room there is, so the same
 * drawing fits a laptop, a big screen and a phone.
 */
export function boardGeometry(width: number, room: number, cards: CardState[]) {
  const rail = width < RAIL_BELOW;
  const sides = twoSides(cards);
  const cardW = rail
    ? width - CARDS_AT
    : clamp(Math.round(width * 0.289), 292, 400);
  const between = width - cardW * 2;
  const globe = rail ? 132 : clamp(Math.round(between * 0.5), 130, 260);
  const middleW = rail ? width : between - 40;
  const middleH = globe + 176;

  // Those that are off fold down, and the rest share the height left.
  const share = (list: CardState[]) => {
    const on = list.filter((c) => c.on).length;
    if (!on) return 148;
    const taken = (list.length - on) * OFF_HEIGHT + (list.length - 1) * GAP;
    return Math.floor((room - GAP - taken) / on);
  };
  const cardH = rail ? 128 : clamp(Math.min(...sides.map(share)), 122, 148);
  const heightOf = (card: CardState) => (card.on ? cardH : OFF_HEIGHT);
  const stack = (list: CardState[]) =>
    list.reduce((n, card) => n + heightOf(card), 0);
  const gapOf = (list: CardState[]) =>
    list.length < 2
      ? GAP
      : clamp(
          Math.floor((room - GAP - stack(list)) / (list.length - 1)),
          GAP,
          26,
        );
  const full = (list: CardState[]) =>
    stack(list) + gapOf(list) * Math.max(0, list.length - 1);

  const at = {} as Record<
    RuleKey,
    { x: number; y: number; height: number; line: number; right: boolean }
  >;
  const middleX = Math.round(width / 2);
  let height: number;
  let middleTop: number;
  if (rail) {
    middleTop = 30;
    let y = middleTop + middleH + 22;
    for (const card of sides.flat()) {
      const h = heightOf(card);
      const line = y + (card.on ? 27 : h / 2);
      at[card.key] = { x: CARDS_AT, y, height: h, line, right: true };
      y += h + GAP;
    }
    height = y + 8;
  } else {
    height = Math.max(room, ...sides.map((s) => full(s) + GAP), middleH + 24);
    middleTop = Math.round((height - middleH) / 2);
    sides.forEach((list, i) => {
      let y = Math.round((height - full(list)) / 2);
      for (const card of list) {
        const h = heightOf(card);
        at[card.key] = {
          x: i ? width - cardW : 0,
          y,
          height: h,
          line: y + h / 2,
          right: i === 1,
        };
        y += h + gapOf(list);
      }
    });
  }

  // Every line on a side meets at one point beside the globe.
  const reach = globe / 2 + 12;
  const portOf = (key: RuleKey): Point => [
    !rail && at[key].right ? middleX + reach : middleX - reach,
    middleTop + globe / 2,
  ];
  const edgeOf = (key: RuleKey): Point => [
    at[key].right ? at[key].x : at[key].x + cardW,
    at[key].line,
  ];

  /** From SalesCenta AI out to a card. */
  const pathTo = (key: RuleKey) => {
    const [px, py] = portOf(key);
    const [x, y] = edgeOf(key);
    if (rail) {
      return `M${px} ${py}H${LANE + 12}q-12 0 -12 12V${y - 8}q0 8 8 8H${x}`;
    }
    const pull = (x - px) * 0.6;
    return `M${px} ${py}C${round(px + pull)} ${py} ${round(x - pull)} ${y} ${x} ${y}`;
  };
  /** And from the card in to it. */
  const pathFrom = (key: RuleKey) => {
    const [px, py] = portOf(key);
    const [x, y] = edgeOf(key);
    if (rail) {
      return `M${x} ${y}H${LANE + 8}q-8 0 -8 -8V${py + 12}q0 -12 12 -12H${px}`;
    }
    const pull = (x - px) * 0.6;
    return `M${x} ${y}C${round(x - pull)} ${y} ${round(px + pull)} ${py} ${px} ${py}`;
  };

  const on = sides
    .flat()
    .filter((c) => c.on)
    .map((c) => c.key);
  // On a phone they share one line down the side, drawn once.
  const last = on[on.length - 1];
  const lines = !last
    ? ""
    : rail
      ? pathTo(last) +
        on
          .slice(0, -1)
          .map((key) => `M${LANE + 8} ${at[key].line}H${CARDS_AT}`)
          .join("")
      : on.map(pathTo).join("");
  const ports = new Map(on.map((key) => [portOf(key).join(), portOf(key)]));
  const ends =
    on.map((key) => circle(edgeOf(key), 3.5)).join("") +
    [...ports.values()].map((p) => circle(p, 4.5)).join("");

  return {
    rail,
    width,
    height,
    cardW,
    globe,
    middle: {
      left: Math.round(middleX - middleW / 2),
      top: middleTop,
      width: middleW,
      height: middleH,
    },
    /** Top to bottom, left then right: also the order they're read in. */
    order: sides.flat().map((c) => c.key),
    at,
    lines,
    ends,
    pathTo,
    pathFrom,
    endsOf: (key: RuleKey) =>
      circle(edgeOf(key), 4.5) + circle(portOf(key), 5.5),
  };
}

export type BoardGeometry = ReturnType<typeof boardGeometry>;
