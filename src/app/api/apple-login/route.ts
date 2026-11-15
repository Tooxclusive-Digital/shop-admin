import { NextRequest, NextResponse } from "next/server";
import { serverBackendUrl } from "@/shared/lib/server-backend-url";

// Proxies what Apple's sign-in popup returned to the backend, which checks
// it with Apple. Mirrors google-login.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { idToken, code, firstName, lastName } = body ?? {};
  if (!idToken || typeof idToken !== "string") {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

  try {
    const res = await fetch(`${serverBackendUrl()}/api/auth/apple`, {
      method: "POST",
      body: JSON.stringify({
        idToken,
        code: str(code),
        firstName: str(firstName),
        lastName: str(lastName),
      }),
      headers: { "Content-Type": "application/json" },
    });

    const payload = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: payload?.message ?? "Apple sign-in failed" },
        { status: res.status },
      );
    }
    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Apple sign-in failed" },
      { status: 500 },
    );
  }
}
