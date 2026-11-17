/**
 * Buttons on a brand-blue surface: the guided tours' caption card
 * (TourPlayer) and the onboarding guide on Home. A white outline for the
 * secondary actions and one solid white button for the main one, so both
 * cards read as the same family. The solid one is coloured through the
 * variables, as globals.css greys text-primary links in dark mode.
 */
export const ON_PRIMARY = {
  outline:
    "border-primary-foreground/50 bg-transparent text-sm text-primary-foreground shadow-none hover:bg-primary-foreground/15 hover:text-primary-foreground",
  solid:
    "bg-primary-foreground px-4 text-sm font-semibold text-[var(--primary)] hover:bg-primary-foreground/90 dark:text-[var(--background)]",
};
