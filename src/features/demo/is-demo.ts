/**
 * The public demo (demo.salescenta.com) is this admin built with
 * NEXT_PUBLIC_DEMO=true: visitors are signed straight into Ìtura, a
 * made-up store the backend rebuilds every night.
 */
export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO === "true";

/** The demo, where the real admin's guided tours play. */
export const DEMO_URL = "https://demo.salescenta.com";

/** Where "Start your free store" goes: sign-up on the real admin. */
export const SIGNUP_URL = "https://app.salescenta.com/signup";
