import { bigOrdersTour } from "./big-orders-tour";
import { numbersTour } from "./numbers-tour";
import { tillTour } from "./till-tour";
import type { TourDefinition } from "./tour-types";
import { websiteTour } from "./website-tour";
import { whatsappTour } from "./whatsapp-tour";

/**
 * The guided tours, the featured one first. They run on the merchant's
 * own store and never save anything (tour-types.ts).
 */
export const TOURS: TourDefinition[] = [
  whatsappTour,
  websiteTour,
  tillTour,
  bigOrdersTour,
  numbersTour,
];

export type TourMode = "play" | "guided";

/**
 * The sidebar and settings links this person can open (their plan, role
 * and plugins allowed), or null when not known, e.g. a tour started from a
 * link, which then shows every step whose page loads.
 */
export type OpenLinks = readonly string[] | null;

/** Whether everything a tour or step needs is open to this person. */
export function canOpen(needs: readonly string[], open: OpenLinks) {
  return !open || needs.every((link) => open.includes(link));
}

/**
 * Starting a tour is an event, so the start card and the tours dialog
 * don't need to sit inside the player.
 */
export const START_TOUR_EVENT = "salescenta:start-tour";

export function startTour(id: string, mode: TourMode, open: OpenLinks) {
  window.dispatchEvent(
    new CustomEvent(START_TOUR_EVENT, { detail: { id, mode, open } }),
  );
}

/**
 * The tours dialog opens from "Guided tours" in the account menu, by
 * event, so it's mounted once in the layout.
 */
export const OPEN_TOURS_EVENT = "salescenta:open-tours";

export function openToursDialog(open: OpenLinks = null) {
  window.dispatchEvent(new CustomEvent(OPEN_TOURS_EVENT, { detail: { open } }));
}
