import { NextRequest, NextResponse } from "next/server";
import { serverBackendUrl } from "@/shared/lib/server-backend-url";

/**
 * Redeems a support-access handoff code and returns what next-auth needs
 * to establish a session as the merchant.
 *
 * This runs server-side on purpose. The backend's response carries a live
 * impersonation token, and proxying it here keeps that token out of the
 * browser's network tab — the client only ever sees the shape it must
 * pass to signIn(), which lands in an httpOnly cookie immediately after.
 *
 * The code itself is single-use with a 60-second life, so even the URL
 * that carried it here is spent by the time this returns.
 */
export async function POST(req: NextRequest) {
  const { code } = await req.json();

  if (!code || typeof code !== "string") {
    return NextResponse.json({ message: "Missing code." }, { status: 400 });
  }

  try {
    const res = await fetch(
      `${serverBackendUrl()}/api/support-access/redeem`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      },
    );

    const payload = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        {
          message:
            payload?.error?.message ??
            payload?.message ??
            "This link is no longer valid.",
        },
        { status: res.status },
      );
    }

    const data = payload?.data ?? payload;

    if (!data?.accessToken || !data?.user) {
      return NextResponse.json(
        { message: "Unexpected response from the server." },
        { status: 502 },
      );
    }

    // Shaped to match what the credentials provider expects from a normal
    // login — including expiresIn, which despite its name is an absolute
    // epoch millisecond value here, not a duration (see auth.service.ts:118).
    // Passing 1800 as a duration would have the session think it expires
    // in 1970, and every request after that behaves as though the token
    // had already lapsed.
    //
    // No refresh token: an impersonation session is deliberately not
    // renewable, so handing one over would be a lie the client acts on.
    return NextResponse.json(
      {
        user: data.user,
        backendTokens: {
          accessToken: data.accessToken,
          refreshToken: null,
          expiresIn: Date.now() + 30 * 60 * 1000,
        },
        // The merchant's real permissions, derived server-side from their
        // role and plan. An empty list authenticates fine and then hides
        // most of admin, which reads as a broken session.
        permissions: data.permissions ?? [],
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("[support-access] redeem failed:", err);
    return NextResponse.json(
      { message: "Couldn't start the session." },
      { status: 500 },
    );
  }
}
