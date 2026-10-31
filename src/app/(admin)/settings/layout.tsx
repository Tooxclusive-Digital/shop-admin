"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { isSettingsPath } from "@/features/admin-nav/config/admin-nav.config";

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

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  const inSettings = segments[0] === "settings";
  const isSettingsRoot = pathname === "/settings";
  // The settings sidebar already says which page this is, so the trail
  // starts at the page itself and only appears on deeper routes (a
  // store's details, say) as a way back up to it.
  const trail = segments.slice(1);

  const crumbs =
    inSettings && !isSettingsRoot && trail.length > 1
      ? trail.map((seg, idx) => {
          const href = "/settings/" + trail.slice(0, idx + 1).join("/");
          const label = LABELS[seg]
            ? LABELS[seg]
            : isProbablyId(seg)
              ? "Details"
              : seg.charAt(0).toUpperCase() + seg.slice(1);

          return { href, label, isLast: idx === trail.length - 1 };
        })
      : [];

  // No header at all when there is no trail — an empty one still spent
  // its bottom margin, leaving the page sitting lower than every other
  // top-level page.
  const showCrumbs = !isSettingsRoot && inSettings && crumbs.length > 0;

  return (
    <div>
      {/* Phones have no sidebar, so the way back to the list of settings
          is a link on the page; the sidebar's own back row covers
          larger screens. */}
      {!isSettingsRoot && isSettingsPath(pathname) && (
        <Link
          href="/settings"
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground md:hidden"
        >
          <ChevronLeft className="size-4" />
          Settings
        </Link>
      )}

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
