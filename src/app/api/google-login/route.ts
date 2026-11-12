import { NextRequest, NextResponse } from "next/server";
import { serverBackendUrl } from "@/shared/lib/server-backend-url";

// Proxies the Google ID token to the backend, mirroring custom-login.
export async function POST(req: NextRequest) {
  const { idToken } = await req.json().catch(() => ({}));
  if (!idToken || typeof idToken !== "string") {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  try {
    const res = await fetch(
      `${serverBackendUrl()}/api/auth/google`,
      {
        method: "POST",
        body: JSON.stringify({ idToken }),
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      },
    );

    const payload = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: payload?.message ?? "Google sign-in failed" },
        { status: res.status },
      );
    }
    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Google sign-in failed" },
      { status: 500 },
    );
  }
}
