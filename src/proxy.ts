/* eslint-disable @typescript-eslint/no-explicit-any */
// src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { isSubscriptionUsable } from "@/features/subscription/config/plan-features.map";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import { serverBackendUrl } from "@/shared/lib/server-backend-url";
import { jwtExpiresAt } from "@/shared/lib/jwt-expiry";

const PUBLIC_ROUTES = [
  "/",
  "/login",
  // Clears the site's cookies for a sign-in that keeps failing.
  "/reset-session",
  "/signup",
  "/2fa",
  "/no-store-access",
  "/trial-ended",
  "/billing",
  "/billing/plans",
  "/setup",
  "/forgot-password",
  "/reset-password",
  "/invite",
  "/mobile-checkout",
  // The route that *establishes* a support session. Gating it behind a
  // session is circular: the operator has none yet, so the proxy would
  // redirect to "/" before the page could redeem its handoff code and
  // sign in. Safe to expose — the code it carries is single-use, dies in
  // 60 seconds, and is worthless without a live grant behind it.
  "/support-access/enter",
  // Approving another product's connection (CentaHR). The page checks
  // the sign-in itself, so it can bring someone back to it afterwards
  // with CentaHR's query intact; the redirect to "/" here would drop it.
  "/connect",
];

// The sign-in cookie under every name next-auth has used: plain on http,
// __Secure- on https, and split into .0, .1, … pieces when it grew too big
// for one cookie (an owner's used to be six).
const SESSION_COOKIE = /^(__Secure-)?next-auth\.session-token(\.\d+)?$/;

const hasSessionCookie = (request: NextRequest) =>
  request.cookies.getAll().some(({ name }) => SESSION_COOKIE.test(name));

/**
 * Sends someone whose sign-in can't be used to `to`, with every piece of
 * their sign-in cookie cleared. Deleting only the plain cookie name left
 * a split cookie's pieces behind, so the next page still looked signed in,
 * was refused again, and bounced: the "page flicking" a merchant saw,
 * fixable only by clearing cookies by hand.
 */
function signedOut(request: NextRequest, to: string) {
  const res = NextResponse.redirect(new URL(to, request.url));
  for (const { name } of request.cookies.getAll()) {
    if (!SESSION_COOKIE.test(name)) continue;
    res.cookies.set(name, "", {
      maxAge: 0,
      path: "/",
      // A __Secure- cookie only accepts a Secure overwrite.
      secure: name.startsWith("__Secure-"),
    });
  }
  return res;
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── Skip static and public routes ────────────────────────
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/public") ||
    pathname.startsWith("/api") ||
    PUBLIC_ROUTES.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`),
    )
  ) {
    return NextResponse.next();
  }

  // ── Get session token ─────────────────────────────────────
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // ── Not logged in → login ─────────────────────────────────
  // A sign-in cookie that's there but can't be read (stale pieces, an old
  // secret) is cleared on the way, or it would keep being sent.
  if (!token) {
    return hasSessionCookie(request)
      ? signedOut(request, "/?reason=session_expired")
      : NextResponse.redirect(new URL("/", request.url));
  }

  const backendTokens = (token as any)?.backendTokens;
  const accessToken = backendTokens?.accessToken;

  // ── Access token expired: let the browser renew it ────────
  // It lasts 4 hours. The browser trades it for a new one with the
  // refresh token (7 days) the first time a call is refused, and saves
  // that into this cookie. Checking with it here could only be refused,
  // and signing out over that ended sessions with days left. Worse, a
  // prefetch in the background cleared the cookie under a page that
  // stayed open, which then sat on its loading bar for good. So let the
  // page load, and sign out only once the refresh token has run out too.
  // A support session has no refresh token, so it still ends here.
  const accessExpiresAt = jwtExpiresAt(accessToken);
  if (accessExpiresAt !== null && accessExpiresAt <= Date.now() + 30_000) {
    const refreshExpiresAt = jwtExpiresAt(backendTokens?.refreshToken);
    return refreshExpiresAt !== null && refreshExpiresAt > Date.now()
      ? NextResponse.next()
      : signedOut(request, "/?reason=session_expired");
  }

  // ── Subscription check — every dashboard route ────────────
  // Runs for anything not already exempted via PUBLIC_ROUTES above
  // (which already excludes /billing and /billing/plans themselves).
  // Previously only enforced client-side deep inside the dashboard shell
  // (sidebar/topnav still rendered, briefly, before a redirect fired) —
  // this stops it before any dashboard chrome is ever sent.
  try {
    const res = await fetch(`${serverBackendUrl()}/api/subscriptions/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    // 403 as well as 401: a support session whose grant was revoked or
    // expired comes back 403, and it can never recover — no refresh will
    // revive a grant the merchant ended. Treating it like any other
    // forbidden response left the operator sitting in a dashboard where
    // every request failed silently.
    if (res.status === 401 || res.status === 403) {
      const reason =
        res.status === 403 ? "support_session_ended" : "session_expired";
      return signedOut(request, `/?reason=${reason}`);
    }

    if (res.ok) {
      const data = await res.json();
      const subscription = data?.data ?? null;

      if (!isSubscriptionUsable(subscription)) {
        const isCustom = isEnterprisePlan(subscription?.plan?.name);
        const neverConverted = !!subscription?.trialEndsAt;
        // Enterprise/lapsed-paid → /billing (renew/bank details for an
        // existing plan). Never converted from trial → its own dedicated
        // page, not /billing/plans, since that page is for a subscriber
        // voluntarily browsing/changing plans, not someone forced here.
        const destination = isCustom
          ? "/billing"
          : neverConverted
            ? "/trial-ended"
            : "/billing";
        return NextResponse.redirect(new URL(destination, request.url));
      }
    }
  } catch {
    // Fail open here — an unreachable subscription check shouldn't lock
    // every merchant out of the dashboard; the store check below and
    // client-side gates elsewhere still apply.
  }

  // ── Store check — only on dashboard ──────────────────────
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    try {
      const res = await fetch(
        `${serverBackendUrl()}/api/stores/accessible-stores`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          cache: "no-store",
        },
      );

      // ── Session expired, or a support session that ended ──
      if (res.status === 401 || res.status === 403) {
        const reason =
          res.status === 403 ? "support_session_ended" : "session_expired";
        return signedOut(request, `/?reason=${reason}`);
      }

      if (res.ok) {
        const data = await res.json();
        if (!data?.data?.length) {
          return NextResponse.redirect(
            new URL("/no-store-access?reason=no_stores", request.url),
          );
        }
      }
    } catch {
      return NextResponse.redirect(
        new URL("/no-store-access?reason=error", request.url),
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)",
  ],
};
