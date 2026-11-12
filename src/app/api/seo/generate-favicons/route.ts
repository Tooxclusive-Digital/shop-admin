import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import axios from "axios";
import { authOptions } from "@/lib/auth/auth-options";
import { serverBackendUrl } from "@/shared/lib/server-backend-url";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.backendTokens?.accessToken) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // body should be: { storeId, sourceUrl }
  const { data } = await axios.post(
    `${serverBackendUrl()}/api/media/seo/generate-favicons`,
    body,
    {
      headers: {
        Authorization: `Bearer ${session.backendTokens.accessToken}`,
      },
    }
  );

  console.log("Favicon generation response data:", data);

  return NextResponse.json(data);
}
