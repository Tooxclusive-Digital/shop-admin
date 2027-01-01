import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { serverBackendUrl } from "@/shared/lib/server-backend-url";

export type SignedInPerson = {
  userId?: string;
  companyId?: string;
  /** Their stores' names, since an id says little to whoever reads it. */
  stores?: string;
};

const names = new Map<string, string>();

/** Who a request came from, by its sign-in cookie. Nobody is fine too. */
export async function signedInPerson(
  cookie: string | null,
): Promise<SignedInPerson> {
  if (!cookie) return {};
  try {
    const token = await getToken({
      req: new NextRequest("http://localhost", { headers: { cookie } }),
      secret: process.env.NEXTAUTH_SECRET,
    });
    if (!token?.user) return {};
    const { id, companyId } = token.user;
    return {
      userId: id,
      companyId,
      stores: await storesOf(id, token.backendTokens?.accessToken),
    };
  } catch {
    return {};
  }
}

async function storesOf(userId: string, accessToken?: string) {
  const known = names.get(userId);
  if (known || !accessToken) return known;
  const res = await fetch(
    `${serverBackendUrl()}/api/stores/accessible-stores`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    },
  ).catch(() => null);
  const body = res?.ok ? await res.json().catch(() => null) : null;
  const stores: { name?: string }[] = body?.data ?? [];
  const list = stores
    .map((store) => store.name)
    .filter(Boolean)
    .join(", ")
    .slice(0, 200);
  if (!list) return undefined;
  if (names.size >= 500) names.clear();
  names.set(userId, list);
  return list;
}
