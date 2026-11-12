import { NextRequest, NextResponse } from "next/server";
import { serverBackendUrl } from "@/shared/lib/server-backend-url";

export async function GET(req: NextRequest) {
  const domain = req.nextUrl.searchParams.get("domain") ?? "";
  if (!domain) return NextResponse.json({ available: false });

  const res = await fetch(
    `${serverBackendUrl()}/api/setup/check-domain?domain=${encodeURIComponent(domain)}`,
  );

  const data = await res.json();
  return NextResponse.json(data);
}
