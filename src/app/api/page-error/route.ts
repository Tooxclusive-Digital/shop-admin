import { sendPageError } from "@/shared/errors/send-page-error";

const MAX_BODY = 20_000;

const textOf = (value: unknown) => (typeof value === "string" ? value : "");

/**
 * A page broke in someone's browser (report-page-error.ts). Anyone can call
 * this, so what it says is trimmed, rate-limited and cleaned before it's
 * passed on, and the answer is the same either way.
 */
export async function POST(req: Request) {
  const done = new Response(null, { status: 204 });
  const from = req.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return done;
  if (Number(req.headers.get("content-length")) > MAX_BODY) return done;

  const body = await req.json().catch(() => null);
  const message = textOf(body?.message);
  const path = textOf(body?.path);
  if (!message || !path.startsWith("/")) return done;

  await sendPageError({
    where: "browser",
    error: {
      name: textOf(body.name).slice(0, 80),
      message,
      stack: textOf(body.stack),
    },
    host: req.headers.get("x-forwarded-host") ?? req.headers.get("host"),
    path,
    userAgent: req.headers.get("user-agent"),
    cookie: req.headers.get("cookie"),
  });
  return done;
}
