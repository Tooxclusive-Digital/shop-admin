/* eslint-disable @typescript-eslint/no-explicit-any */
// src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { isSubscriptionUsable } from "@/features/subscription/config/plan-features.map";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";

const PUBLIC_ROUTES = [
  "/",
  "/login",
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
];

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
  if (!token) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const accessToken = (token as any)?.backendTokens?.accessToken;

  // ── Subscription check — every dashboard route ────────────
  // Runs for anything not already exempted via PUBLIC_ROUTES above
  // (which already excludes /billing and /billing/plans themselves).
  // Previously only enforced client-side deep inside the dashboard shell
  // (sidebar/topnav still rendered, briefly, before a redirect fired) —
  // this stops it before any dashboard chrome is ever sent.
  try {
    const res = await fetch(`${process.env.API_URL}/api/subscriptions/me`, {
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
      const redirectRes = NextResponse.redirect(
        new URL(`/?reason=${reason}`, request.url),
      );
      redirectRes.cookies.delete("next-auth.session-token");
      redirectRes.cookies.delete("__Secure-next-auth.session-token");
      return redirectRes;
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
        `${process.env.API_URL}/api/stores/accessible-stores`,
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
        const redirectRes = NextResponse.redirect(
          new URL(`/?reason=${reason}`, request.url),
        );
        redirectRes.cookies.delete("next-auth.session-token");
        redirectRes.cookies.delete("__Secure-next-auth.session-token");
        return redirectRes;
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
