/**
 * Asks the admin tour to start, from anywhere.
 *
 * The tour's hook lives in AdminTopNav, which is mounted on every admin
 * route — it has to, since the tour navigates between pages and resumes
 * on each. Its entry point lives in the account menu, so the two talk
 * through a window event instead of a shared provider.
 */
export const START_TOUR_EVENT = "salescenta:start-tour";

export function requestTourStart() {
  window.dispatchEvent(new Event(START_TOUR_EVENT));
}
