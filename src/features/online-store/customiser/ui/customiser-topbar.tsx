"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, ExternalLink, Eye, Monitor, MoreHorizontal, Tablet, Smartphone } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { friendlyTitle } from "../helpers/helpers";
import type { StorefrontSectionId } from "./customiser-sidebar";
import { SaveStatus } from "../helpers/save-status";
import { ThemeLiveBadge } from "./theme-live-badge";
import { ShopOfflineDialog } from "./shop-offline-dialog";
import { PublishConfirmDialog } from "./publish-confirm-dialog";
import { useLiveStoreUrl } from "../hooks/use-live-store-url";
import {
  useDraftPreviewToken,
  useSetShopOffline,
  useStoreThemeStatus,
} from "../../core/hooks/use-storefront-overrides";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";
import type { PreviewBreakpoint } from "../types/customiser.type";

const BREAKPOINTS: { id: PreviewBreakpoint; label: string; icon: typeof Monitor }[] = [
  { id: "desktop", label: "Desktop", icon: Monitor },
  { id: "tablet", label: "Tablet", icon: Tablet },
  { id: "mobile", label: "Mobile", icon: Smartphone },
];

export function CustomiserTopBar({
  section,
  storeId,
  breakpoint,
  onBreakpointChange,
}: {
  section: StorefrontSectionId;
  storeId: string;
  breakpoint: PreviewBreakpoint;
  onBreakpointChange: (bp: PreviewBreakpoint) => void;
}) {
  const router = useRouter();
  const [publishOpen, setPublishOpen] = React.useState(false);
  const { url: liveStoreUrl } = useLiveStoreUrl(storeId);
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const previewToken = useDraftPreviewToken(session, axios, storeId);
  const themeStatus = useStoreThemeStatus(session, axios, storeId);
  // Nothing new to preview once the draft matches what's already
  // published — "View live site" already shows exactly that.
  const showPreviewDraft = themeStatus.data?.hasDraftChanges ?? true;

  // Never published: the first publish opens the shop. Not said until the
  // status is known, so the button doesn't change its words.
  const neverOpened = themeStatus.data?.published.exists === false;
  const isPaused = !!themeStatus.data?.isPaused;
  const [offlineOpen, setOfflineOpen] = React.useState(false);
  const setOffline = useSetShopOffline(session, axios, storeId);

  async function handleOpenAgain() {
    try {
      await setOffline.mutateAsync(false);
      toast.success("Your shop is open again");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't open your shop",
      );
    }
  }

  async function handlePreviewDraft() {
    if (!liveStoreUrl) return;
    try {
      const { token } = await previewToken.mutateAsync();
      window.open(
        `${liveStoreUrl}?preview_token=${encodeURIComponent(token)}`,
        "_blank",
        "noopener,noreferrer",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't create a preview link",
      );
    }
  }

  return (
    <div className="sticky top-0 z-20 flex items-center gap-4 border-b bg-card px-4 py-3">
      {/* Back */}
      <Button
        variant="ghost"
        className="h-9 w-9 shrink-0 p-0"
        onClick={() => router.push("/online-store")}
        aria-label="Back to Website"
      >
        <ArrowLeft className="size-4" />
      </Button>

      {/* Title + section + status */}
      <div className="min-w-0 shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold truncate">Website</h2>
          <span className="text-xs text-muted-foreground">/</span>
          <span className="text-sm font-medium truncate">
            {friendlyTitle(section)}
          </span>
          <SaveStatus />
          <ThemeLiveBadge storeId={storeId} onPublishClick={() => setPublishOpen(true)} />
        </div>
        <p className="text-xs text-muted-foreground truncate">
          Edit this section — changes show in the preview
        </p>
      </div>

      {/* Breakpoint switcher — spreads across the middle */}
      <div className="hidden flex-1 items-center justify-center gap-1 md:flex">
        {BREAKPOINTS.map((bp) => {
          const Icon = bp.icon;
          const isActive = breakpoint === bp.id;
          return (
            <Button
              key={bp.id}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onBreakpointChange(bp.id)}
              aria-label={`Preview at ${bp.label} width`}
              aria-pressed={isActive}
              className={cn(
                "h-8 w-8 p-0",
                isActive && "bg-muted text-foreground",
              )}
            >
              <Icon className="size-4" />
            </Button>
          );
        })}
      </div>

      {/* Global actions */}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {liveStoreUrl && (showPreviewDraft || neverOpened || isPaused) && (
          <Button
            size="sm"
            variant="secondary"
            onClick={handlePreviewDraft}
            disabled={previewToken.isPending}
          >
            <Eye className="size-4" />
            {previewToken.isPending
              ? "Opening…"
              : neverOpened || isPaused
                ? "Preview"
                : "Preview draft"}
          </Button>
        )}

        {liveStoreUrl && !neverOpened && !isPaused && (
          <Button size="sm" variant="secondary" asChild>
            <a
              // Leaves any preview open in this browser, which would show
              // the draft instead.
              href={`${liveStoreUrl}?exit_preview=1`}
              target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" />
              View live site
            </a>
          </Button>
        )}

        <div data-tour="customiser-publish">
          <PublishConfirmDialog
            storeId={storeId}
            open={publishOpen}
            onOpenChange={setPublishOpen}
            firstTime={neverOpened}
          >
            <Button size="sm" variant={isPaused ? "secondary" : "default"}>
              {neverOpened ? "Open my shop" : "Publish"}
            </Button>
          </PublishConfirmDialog>
        </div>

        {isPaused && (
          <Button
            size="sm"
            onClick={handleOpenAgain}
            disabled={setOffline.isPending}
          >
            {setOffline.isPending ? "Opening…" : "Open my shop"}
          </Button>
        )}

        {themeStatus.data?.published.exists && !isPaused && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="size-8 p-0"
                aria-label="More actions"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setOfflineOpen(true)}>
                Take my shop offline
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <ShopOfflineDialog
          storeId={storeId}
          open={offlineOpen}
          onOpenChange={setOfflineOpen}
        />
      </div>
    </div>
  );
}
