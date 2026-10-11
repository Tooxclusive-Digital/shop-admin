"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LABELS: Record<string, string> = {
  settings: "Settings",
  stores: "Stores",
  "audit-logs": "Audit Logs",
  "payment-methods": "Payment Methods",
  domains: "Domains",
  "access-control": "Access Control",
  account: "Account",
  "invoice-template": "Invoice Template",
  "tax-settings": "Tax Settings",
  shipping: "Shipping",
  locations: "Locations",
  "bank-accounts": "Bank Accounts",
  colours: "Colours",
  integrations: "Integrations",
  developers: "API & Webhooks",
  "quote-branding": "Quote Branding",
  bookings: "Bookings",
};

function isProbablyId(segment: string) {
  return segment.length >= 16 || segment.includes("-");
}

// Pages that still live under /settings/* but are no longer reached
// through Settings — they have their own sidebar sections (Storefront,
// Team, Store Setup, Developer) and their tiles are gone from the
// Settings page. A "Settings /" crumb here would point at a page that
// no longer lists them, so these render without one; the route is a
// leftover of where they used to live, not where they are now.
const RELOCATED = new Set([
  "shipping",
  "locations",
  "payment-methods",
  "bank-accounts",
  "tax-settings",
  "domains",
  "colours",
  "integrations",
  "developers",
  "access-control",
  "email-configuration",
]);

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  const inSettings = segments[0] === "settings";
  const isSettingsRoot = pathname === "/settings";
  const isRelocated = segments.length > 1 && RELOCATED.has(segments[1]);

  // A relocated page is its own top level now, so its trail starts at
  // itself rather than under Settings. On the page itself that leaves
  // nothing to show; deeper routes still get a trail back to its index.
  const trail = isRelocated ? segments.slice(1) : segments;
  const prefix = isRelocated ? "/settings" : "";

  const crumbs =
    inSettings && !isSettingsRoot && trail.length > 1
      ? trail.map((seg, idx) => {
          const href = prefix + "/" + trail.slice(0, idx + 1).join("/");
          const label = LABELS[seg]
            ? LABELS[seg]
            : isProbablyId(seg)
              ? "Details"
              : seg.charAt(0).toUpperCase() + seg.slice(1);

          return { href, label, isLast: idx === trail.length - 1 };
        })
      : [];

  // No header at all when there is no trail — an empty one still spent
  // its bottom margin, leaving relocated pages sitting lower than every
  // other top-level page.
  const showCrumbs = !isSettingsRoot && inSettings && crumbs.length > 0;

  return (
    <div>
      {showCrumbs && (
        <header className="mb-3">
          <nav className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {crumbs.map((c, i) => (
              <span key={c.href} className="flex items-center gap-2">
                {i > 0 && <span>/</span>}
                {c.isLast ? (
                  <span className="text-foreground font-medium">{c.label}</span>
                ) : (
                  <Link href={c.href} className="hover:text-foreground">
                    {c.label}
                  </Link>
                )}
              </span>
            ))}
          </nav>
        </header>
      )}

      <main>{children}</main>
    </div>
  );
}
