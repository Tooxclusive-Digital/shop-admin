/**
 * Tells us when a page breaks in someone's browser. src/app/api/page-error
 * takes it from here; what it may pass on is decided there.
 */

// A page that fails over and over says so once per error, and stops here.
const MOST_PER_LOAD = 10;
const reported = new Set<string>();

// Nothing on the page broke: the connection dropped, a request was given up
// on, the API said no (its own logs have that), or the browser wouldn't
// autoplay a video.
const NOT_A_FAULT =
  /^(Failed to fetch|Load failed)( \(.*\))?$|^NetworkError when attempting|^Network Error$|^The network connection was lost|^Request aborted$|^timeout of \d+ms exceeded$|^Request failed with status code \d+$/;
const NOT_A_FAULT_NAMES = new Set(["AbortError", "NotAllowedError"]);

// React found the page differed from what the server sent, and drew it again
// by itself. Browser extensions and translators cause most of these.
const REDRAWN = /Minified React error #(418|419|421|422|423|425)\b/;

const EXTENSION = /\b[a-z-]+-extension:\/\//;

/** `file` is where the browser says it happened, for an error without a trace. */
export function reportPageError(error: unknown, file = "") {
  if (!(error instanceof Error)) return;
  const { name, message, stack = "" } = error;

  // It happened on our server, which reports it with the real message
  // (src/instrumentation.ts). Only this number reaches the browser.
  if ("digest" in error && error.digest) return;
  if (NOT_A_FAULT_NAMES.has(name) || NOT_A_FAULT.test(message)) return;
  if (REDRAWN.test(message)) return;

  // Only our own code: not extensions, ad and analytics tags, or what an
  // app's built-in browser adds to the page.
  const trace = `${stack}\n${file}`;
  if (!trace.includes("/_next/") || EXTENSION.test(trace)) return;

  const key = `${name}: ${message}`;
  if (reported.has(key) || reported.size >= MOST_PER_LOAD) return;
  reported.add(key);

  fetch("/api/page-error", {
    method: "POST",
    // Still sent if they leave the page.
    keepalive: true,
    body: JSON.stringify({
      name,
      message: message.slice(0, 1000),
      stack: stack.slice(0, 6000),
      path: window.location.pathname,
    }),
  }).catch(() => {});
}

/**
 * Hears every error nothing else caught, and the ones that leave Next's own
 * "a client-side exception has occurred" page. An error.tsx catches its
 * errors first, so each one calls reportPageError itself.
 */
export function watchForPageErrors() {
  window.addEventListener("error", (event) =>
    reportPageError(event.error, event.filename),
  );
  window.addEventListener("unhandledrejection", (event) =>
    reportPageError(event.reason),
  );
}
