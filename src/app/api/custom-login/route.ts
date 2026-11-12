import { NextRequest, NextResponse } from "next/server";
import { serverBackendUrl } from "@/shared/lib/server-backend-url";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { email, password } = body;

  try {
    // Call backend login directly
    const loginRes = await fetch(
      `${serverBackendUrl()}/api/auth/login`,
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      }
    );

    const payload = await loginRes.json();

    if (loginRes.status === 429) {
      return NextResponse.json(
        {
          error:
            payload?.message ??
            "Too many login attempts. Please wait a moment and try again.",
        },
        { status: 429 }
      );
    }

    if (
      (payload.message && payload.message === "Invalid email or password") ||
      payload.message === "Invalid credentials"
    ) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    if (payload.status === "verification_required") {
      return NextResponse.json(
        {
          requiresVerification: true,
          tempToken: payload.tempToken,
        },
        { status: 200 }
      );
    }

    if (!payload.user || !payload.backendTokens) {
      return NextResponse.json(
        { error: "Invalid response from backend" },
        { status: 400 }
      );
    }
    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
