import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth-options";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.backendTokens?.accessToken) {
    return NextResponse.json({ available: false }, { status: 401 });
  }

  const domain = req.nextUrl.searchParams.get("domain") ?? "";
  if (!domain) return NextResponse.json({ available: false });

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/setup/check-domain?domain=${encodeURIComponent(domain)}`,
    {
      headers: {
        Authorization: `Bearer ${session.backendTokens.accessToken}`,
      },
    },
  );

  const data = await res.json();
  return NextResponse.json(data);
}
