/** Where phones go in the demo: the phone app, passed through at /app
 *  (proxy.ts, DEMO_APP_ORIGIN). */
export const DEMO_APP_PATH = "/app";

/** iPhones, and Android phones (Android tablets don't say "Mobile"). */
export function isPhoneUserAgent(ua: string): boolean {
  return /iPhone|iPod/.test(ua) || (/Android/.test(ua) && /Mobile/.test(ua));
}

/**
 * Sends a phone to the app before the dashboard draws. proxy.ts does this
 * for every request it sees, but some never reach it: a page from a cache
 * (Cloudflare's or the browser's) or from the back button. Runs first
 * thing in <head> on every demo page; same test as isPhoneUserAgent, and
 * never on /app itself, so it can't loop.
 */
export const PHONE_TO_APP_SCRIPT = `(function () {
  var ua = navigator.userAgent;
  if (!(/iPhone|iPod/.test(ua) || (/Android/.test(ua) && /Mobile/.test(ua)))) return;
  function go() {
    if (location.pathname.indexOf("${DEMO_APP_PATH}") !== 0) location.replace("${DEMO_APP_PATH}");
  }
  go();
  addEventListener("pageshow", function (e) { if (e.persisted) go(); });
})();`;
