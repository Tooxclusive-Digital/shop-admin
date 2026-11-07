"use client";

import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { MessageCircle } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useGetNudges } from "@/features/nudges/hooks/use-nudges";
import { useZuriPanel } from "../context/zuri-panel-provider";

/**
 * Mirrors the mobile Expo app's ZuriFab (features/zuri/ui/zuri-fab.tsx in
 * app/) — a floating round chat button, opening the same shared ZuriPanel
 * via context, not a second chat instance. On mobile it sits above the
 * bottom tab bar; on desktop, bottom-right with normal page-corner
 * clearance.
 *
 * Restricted to Overview (/dashboard) rather than shown app-wide: it was
 * overlapping other floating chrome (e.g. the POS cart panel) on
 * screens that need that corner for their own UI.
 */
export function ZuriFab() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { data: nudges = [] } = useGetNudges(session, axios, activeStoreId);
  const { setOpen } = useZuriPanel();
  const { permissions } = useAuthPermissions();

  // Zuri's routes need analytics.read, so it'd fail for anyone else.
  if (pathname !== "/dashboard" || !permissions.includes("analytics.read")) {
    return null;
  }

  return (
    <button
      type="button"
      aria-label="Open Zuri"
      onClick={() => setOpen(true)}
      className="fixed bottom-20 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-95 md:bottom-6"
    >
      <MessageCircle className="h-6 w-6" />
      {nudges.length > 0 && (
        <span className="absolute -top-1 -right-1">
          <Badge
            variant="danger"
            icon={false}
            className="h-[18px] min-w-[18px] justify-center border-2 border-white px-1 text-[10px]"
          >
            {nudges.length > 99 ? "99+" : nudges.length}
          </Badge>
        </span>
      )}
    </button>
  );
}
