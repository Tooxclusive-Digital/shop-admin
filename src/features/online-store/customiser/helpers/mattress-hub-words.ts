import type { Picture } from "../editor/board-parts";

export type HubExtra = {
  slug: string;
  /** Kept so the list can be read here; the shop goes by the slug. */
  name?: string;
  text?: string;
  image?: Picture;
};

export type HubLink = {
  label: string;
  /** As typed here; the shop goes by the category in it. */
  href?: string;
  collection?: string;
  image?: Picture;
};

export type MattressHub = {
  enabled?: boolean;
  category?: string;
  text?: string;
  room?: { title?: string; text?: string };
  insideTitle?: string;
  extrasTitle?: string;
  extras?: HubExtra[];
  more?: { title?: string; links?: HubLink[] };
};

/**
 * What the mattresses' category page says until the shop writes its own.
 * The storefront has the same words (collections/mattress/words.ts in the
 * lsahome theme), so change both.
 */
export const HUB_WORDS = {
  category: "mattress",
  text: "Quality mattresses designed for comfort and support.",
  room: {
    title: "Will it fit your room?",
    text: "Put in your room and pick a size. Everything is drawn to scale, and the prices above follow it.",
  },
  insideTitle: "What’s inside, and who it’s for",
  extrasTitle: "Finish your {size} bed",
  extras: [
    {
      slug: "waterproof-mattress-protector-2",
      name: "Waterproof Mattress Protector",
      text: "Quilted cotton that keeps out spills, dust mites and allergens. Fits up to 15 inches deep.",
      image: {
        src: "/images/lsahome/bed/cut-protector.webp",
        alt: "A quilted white mattress protector, folded, with its green label",
      },
    },
    {
      slug: "memory-foam-topper",
      name: "Memory Foam Topper",
      text: "Three inches of memory foam with cool gel beads, and a cover you can wash.",
      image: {
        src: "/images/lsahome/bed/tile-topper.webp",
        alt: "A memory foam topper strapped onto a mattress",
      },
    },
    {
      slug: "down-alternative-mattress-topper-2",
      name: "Down Alternative Mattress Topper",
      text: "Soft hollow fibre, two and a half inches deep, held on by straps on all sides.",
    },
  ] as HubExtra[],
  links: [
    {
      label: "Bed Linen",
      collection: "bed-linen",
      image: {
        src: "/images/lsahome/bed/tile-bed-linen.webp",
        alt: "A plum bedding set, folded and stacked",
      },
    },
    {
      label: "Pillows",
      collection: "pillows",
      image: {
        src: "/images/lsahome/bed/cut-pillows.webp",
        alt: "Two white pillows with green labels",
      },
    },
    {
      label: "Duvets",
      collection: "duvets",
      image: {
        src: "/images/lsahome/bed/cut-duvet.webp",
        alt: "A white duvet, rolled",
      },
    },
    {
      label: "Throw Blankets",
      collection: "throw-blanket",
      image: {
        src: "/images/lsahome/bed/stack-throws.webp",
        alt: "Three folded throws in a stack",
      },
    },
  ] as HubLink[],
};

/** What is on the page now: the shop's words, or the usual ones. */
export function hubNow(hub: MattressHub = {}) {
  const say = (own: string | undefined, usual: string) => own?.trim() || usual;
  return {
    enabled: hub.enabled !== false,
    text: say(hub.text, HUB_WORDS.text),
    roomTitle: say(hub.room?.title, HUB_WORDS.room.title),
    roomText: say(hub.room?.text, HUB_WORDS.room.text),
    insideTitle: say(hub.insideTitle, HUB_WORDS.insideTitle),
    extrasTitle: say(hub.extrasTitle, HUB_WORDS.extrasTitle),
    extras: hub.extras ?? HUB_WORDS.extras,
    links: hub.more?.links ?? HUB_WORDS.links,
  };
}
