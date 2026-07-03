import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const domain = req.nextUrl.searchParams.get("domain") ?? "";
  if (!domain) return NextResponse.json({ available: false });

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/setup/check-domain?domain=${encodeURIComponent(domain)}`,
  );

  const data = await res.json();
  return NextResponse.json(data);
}
