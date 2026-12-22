"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { isSettingsPath } from "@/features/admin-nav/config/admin-nav.config";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Pages below a list (adding or editing a tax, say) have their own back
  // button to that list, so each page has one way back.
  const [, page, ...below] = pathname.split("/").filter(Boolean);
  const hasOwnBackButton = below.length > 0 || page === "invite";

  return (
    <div>
      {/* Phones have no sidebar, so the way back to the list of settings
          is a link on the page; the sidebar's own back row covers
          larger screens. */}
      {page && !hasOwnBackButton && isSettingsPath(pathname) && (
        <Link
          href="/settings"
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground md:hidden"
        >
          <ChevronLeft className="size-4" />
          Settings
        </Link>
      )}

      <main>{children}</main>
    </div>
  );
}
