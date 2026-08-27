import { NextRequest, NextResponse } from "next/server";

/**
 * Domain availability search — RDAP only, no registrar integration.
 * We don't sell or register domains yet (see store-domain-client.tsx), so
 * this exists purely to tell a merchant "is this name taken" before they
 * go register it elsewhere. RDAP is the IETF-standard successor to WHOIS:
 * public, unauthenticated, no API key, and returns structured JSON.
 *
 * A 404 from the registry's RDAP server means "no record" — i.e.
 * available. Any other 2xx/lookup match means it's registered. This is
 * run server-side (not called directly from the browser) since RDAP
 * servers don't reliably send CORS headers and each TLD is served by a
 * different registry operator.
 */

type BootstrapEntry = [string[], string[]];
type BootstrapDoc = { services: BootstrapEntry[] };

let bootstrapCache: { data: BootstrapDoc; fetchedAt: number } | null = null;
const BOOTSTRAP_TTL_MS = 24 * 60 * 60 * 1000; // IANA's list changes rarely

async function getRdapBaseUrl(tld: string): Promise<string | null> {
  const now = Date.now();
  if (!bootstrapCache || now - bootstrapCache.fetchedAt > BOOTSTRAP_TTL_MS) {
    const res = await fetch("https://data.iana.org/rdap/dns.json", {
      // Revalidate at most once a day — this is IANA's registry list, not
      // per-domain data, so aggressive caching is correct here.
      next: { revalidate: 60 * 60 * 24 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as BootstrapDoc;
    bootstrapCache = { data, fetchedAt: now };
  }

  const entry = bootstrapCache.data.services.find(([tlds]) =>
    tlds.includes(tld),
  );
  const base = entry?.[1]?.[0];
  return base ? base.replace(/\/$/, "") : null;
}

function normalizeDomain(input: string): string | null {
  let s = (input || "").trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "");
  s = s.split("/")[0].split("?")[0].split("#")[0];
  s = s.split(":")[0];
  if (s.endsWith(".")) s = s.slice(0, -1);
  if (s.startsWith("www.")) s = s.slice(4);

  // Must look like an actual host with a TLD — reject bare labels/IPs.
  const HOST_REGEX =
    /^(?=.{1,253}$)(?!-)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
  return HOST_REGEX.test(s) ? s : null;
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("domain") ?? "";
  const domain = normalizeDomain(raw);

  if (!domain) {
    return NextResponse.json(
      { error: "Enter a valid domain, e.g. yourbrand.com" },
      { status: 400 },
    );
  }

  const tld = domain.split(".").pop()!;

  const rdapBase = await getRdapBaseUrl(tld);
  if (!rdapBase) {
    return NextResponse.json(
      {
        domain,
        available: null,
        error: `".${tld}" isn't supported by the public RDAP registry yet.`,
      },
      { status: 200 },
    );
  }

  try {
    const res = await fetch(`${rdapBase}/domain/${domain}`, {
      headers: { Accept: "application/rdap+json" },
      cache: "no-store",
    });

    if (res.status === 404) {
      return NextResponse.json({ domain, available: true });
    }

    if (res.ok) {
      return NextResponse.json({ domain, available: false });
    }

    // Registry-side rate limit / error — not a real answer either way.
    return NextResponse.json(
      { domain, available: null, error: "Could not check this domain right now." },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { domain, available: null, error: "Could not check this domain right now." },
      { status: 200 },
    );
  }
}
