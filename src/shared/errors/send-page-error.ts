/**
 * Sends a line to our log service when a page or a request breaks. Two
 * settings say where, the same two the backend has: LOGTAIL_SOURCE_TOKEN and
 * LOGTAIL_INGEST_HOST. Without both, nothing is sent.
 */

import { signedInPerson } from "./signed-in-person";

type PageError = {
  where: "browser" | "server";
  error: {
    name?: string;
    message: string;
    stack?: string;
    digest?: string;
    cause?: string;
  };
  host: string | null;
  path: string;
  method?: string;
  /** The page's own name for itself, such as /orders/[orderId]. */
  route?: string;
  userAgent: string | null;
  cookie: string | null;
};

// One page failing for everyone mustn't fill the log or hide the others:
// the same error counts once a minute.
const MOST_PER_MINUTE = 60;
let minute = 0;
const sent = new Set<string>();

function isRepeat(key: string) {
  const now = Math.floor(Date.now() / 60_000);
  if (now !== minute) {
    minute = now;
    sent.clear();
  }
  if (sent.has(key) || sent.size >= MOST_PER_MINUTE) return true;
  sent.add(key);
  return false;
}

/** The page, without what would let someone else use an invite or reset link. */
const pageOf = (path: string) =>
  path
    .split(/[?#]/)[0]
    .replace(/\/(invite|reset-password)\/[^/]+/, "/$1/[hidden]")
    .slice(0, 500);

const withoutEmails = (text: string) =>
  text.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]");

/** An error can quote what it choked on, so emails and phone numbers go. */
const withoutPeople = (text: string) =>
  withoutEmails(text).replace(/\+?\d[\d\s().-]{6,}\d/g, "[number]");

/** Only where it happened: the first line can repeat the message. */
const framesOf = (stack = "") =>
  withoutEmails(
    stack
      .split("\n")
      .filter((line) => /^\s*at |^\S*@?https?:\S*:\d+:\d+$/.test(line))
      .slice(0, 15)
      .join("\n"),
  );

export async function sendPageError(problem: PageError) {
  const token = process.env.LOGTAIL_SOURCE_TOKEN;
  const ingest = process.env.LOGTAIL_INGEST_HOST;
  if (!token || !ingest) return;

  const { where, error, userAgent } = problem;
  // Each proxy on the way adds to this; the dashboard's own address is first.
  const host = problem.host?.split(",")[0].trim() ?? null;
  const message = withoutPeople(
    `${error.name || "Error"}: ${error.message}`,
  ).slice(0, 500);
  if (isRepeat(`${where} ${message}`)) return;

  const line = {
    dt: new Date().toISOString(),
    level: "error",
    message,
    service: "dashboard",
    version: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7),
    env: process.env.NODE_ENV,
    where,
    ...(await signedInPerson(problem.cookie)),
    route: problem.route,
    httpRequest: {
      method: problem.method ?? "GET",
      url: `https://${host ?? ""}${pageOf(problem.path)}`,
      userAgent: userAgent?.slice(0, 300),
    },
    error: {
      message,
      stack: framesOf(error.stack),
      digest: error.digest,
      cause: error.cause && withoutPeople(error.cause).slice(0, 300),
    },
  };

  try {
    const res = await fetch(
      /^https?:\/\//.test(ingest) ? ingest : `https://${ingest}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(line),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!res.ok) console.warn(`The log service answered ${res.status}`);
  } catch {
    console.warn("The log service didn't answer");
  }
}
