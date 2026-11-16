import type { TourDefinition } from "./tour-types";
import { whatsappTour } from "./whatsapp-tour";

/** The demo's tours (docs/demo/tours.md), the featured one first. */
export const DEMO_TOURS: TourDefinition[] = [whatsappTour];

export type TourMode = "play" | "guided";

/**
 * Starting a tour is an event, like START_TOUR_EVENT for the onboarding
 * tour, so the start card and the demo bar's menu don't need to sit inside
 * the player.
 */
export const DEMO_TOUR_EVENT = "demo-tour:start";

export function startDemoTour(id: string, mode: TourMode) {
  window.dispatchEvent(
    new CustomEvent(DEMO_TOUR_EVENT, { detail: { id, mode } }),
  );
}
