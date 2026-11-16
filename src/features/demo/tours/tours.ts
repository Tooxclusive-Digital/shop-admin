import { DEMO_URL } from "../is-demo";
import { bigOrdersTour } from "./big-orders-tour";
import { numbersTour } from "./numbers-tour";
import { tillTour } from "./till-tour";
import type { TourDefinition } from "./tour-types";
import { websiteTour } from "./website-tour";
import { whatsappTour } from "./whatsapp-tour";

/** The demo's tours (docs/demo/tours.md), the featured one first. */
export const DEMO_TOURS: TourDefinition[] = [
  whatsappTour,
  websiteTour,
  tillTour,
  bigOrdersTour,
  numbersTour,
];

export type TourMode = "play" | "guided";

/**
 * Starting a tour is an event, so the start card and the tours dialog
 * don't need to sit inside the player.
 */
export const DEMO_TOUR_EVENT = "demo-tour:start";

export function startDemoTour(id: string, mode: TourMode) {
  window.dispatchEvent(
    new CustomEvent(DEMO_TOUR_EVENT, { detail: { id, mode } }),
  );
}

/**
 * The tours dialog opens from "Tours" in the demo bar and "Guided tours"
 * in the account menu, by event, so it's mounted once in the layout.
 */
export const OPEN_TOURS_EVENT = "salescenta:open-tours";

export function openToursDialog() {
  window.dispatchEvent(new Event(OPEN_TOURS_EVENT));
}

/**
 * A tour on the demo: how a real store's admin plays one, since the tours
 * walk through Ìtura's records and must never act on a merchant's own.
 */
export function demoTourLink(id: string, mode: TourMode) {
  return `${DEMO_URL}/?tour=${encodeURIComponent(id)}&${mode === "play" ? "play" : "guided"}=1`;
}
