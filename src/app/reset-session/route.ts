import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * /reset-session: clears this site's cookies in the browser, then goes to
 * the login page. For someone whose sign-in keeps failing because of
 * stale or oversized cookies (an owner's sign-in cookie used to be split
 * over six pieces), which nobody can fix from their account.
 *
 * Cookies only, never storage: the till keeps open and parked sales in
 * localStorage, and those must survive.
 *
 * A page rather than a redirect, so every browser applies the header
 * before moving on. The cookies the request carried are also expired one
 * by one, for browsers without Clear-Site-Data; that catches the
 * HttpOnly sign-in cookies a page's own script can't remove.
 */
export function GET(req: NextRequest) {
  const res = new NextResponse(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/login?reset=1"><title>Signing you out</title></head><body style="font-family:system-ui,sans-serif;padding:2rem">Clearing your sign-in… <a href="/login?reset=1">Continue to login</a></body></html>`,
    {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Clear-Site-Data": '"cookies"',
      },
    },
  );

  for (const { name } of req.cookies.getAll()) {
    res.cookies.set(name, "", {
      maxAge: 0,
      path: "/",
      // __Secure- and __Host- cookies only accept a Secure overwrite.
      secure: name.startsWith("__Secure-") || name.startsWith("__Host-"),
    });
  }

  return res;
}
