"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  ExternalLink,
  Eye,
  Monitor,
  MoreHorizontal,
  Smartphone,
  Tablet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  useDraftPreviewToken,
  useSetShopOffline,
  useStoreThemeStatus,
} from "../../core/hooks/use-storefront-overrides";
import { useLiveStoreUrl } from "../hooks/use-live-store-url";
import type { PreviewBreakpoint } from "../types/customiser.type";
import { PublishConfirmDialog } from "./publish-confirm-dialog";
import { SaveState } from "./save-state";
import { ShopOfflineDialog } from "./shop-offline-dialog";

const BREAKPOINTS: {
  id: PreviewBreakpoint;
  label: string;
  icon: typeof Monitor;
}[] = [
  { id: "desktop", label: "Computer", icon: Monitor },
  { id: "tablet", label: "Tablet", icon: Tablet },
  { id: "mobile", label: "Phone", icon: Smartphone },
];

export function CustomiserTopBar({
  title,
  place,
  storeId,
  path,
  breakpoint,
  onBreakpointChange,
  onPages,
}: {
  /** The shop's name. */
  title: string;
  /** What is open, which a phone shows instead of the name. */
  place: string;
  storeId: string;
  /** The page that is open, which See my shop goes to. */
  path: string;
  breakpoint: PreviewBreakpoint;
  onBreakpointChange: (bp: PreviewBreakpoint) => void;
  /** Opens the list of pages on a phone. */
  onPages: () => void;
}) {
  const router = useRouter();
  const [publishOpen, setPublishOpen] = React.useState(false);
  const [offlineOpen, setOfflineOpen] = React.useState(false);
  const { url: liveStoreUrl } = useLiveStoreUrl(storeId);
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const previewToken = useDraftPreviewToken(session, axios, storeId);
  const themeStatus = useStoreThemeStatus(session, axios, storeId);
  const setOffline = useSetShopOffline(session, axios, storeId);

  // Never published: the first publish opens the shop. Not said until the
  // status is known, so the button doesn't change its words.
  const neverOpened = themeStatus.data?.published.exists === false;
  const isPaused = !!themeStatus.data?.isPaused;
  const isOpen = !!themeStatus.data && !neverOpened && !isPaused;
  // Once the changes are live there is nothing more to see in a preview.
  const hasChanges = themeStatus.data?.hasDraftChanges ?? true;
  const canPreview = !!liveStoreUrl && (hasChanges || neverOpened || isPaused);
  const canVisit = !!liveStoreUrl && isOpen;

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

  async function handlePreview() {
    if (!liveStoreUrl) return;
    try {
      const { token } = await previewToken.mutateAsync();
      window.open(
        `${liveStoreUrl}${path}?preview_token=${encodeURIComponent(token)}`,
        "_blank",
        "noopener,noreferrer",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't create a preview link",
      );
    }
  }

  // Leaves any preview open in this browser, which would show the draft
  // instead.
  const visit = () =>
    window.open(
      `${liveStoreUrl}${path}?exit_preview=1`,
      "_blank",
      "noopener,noreferrer",
    );

  const previewItem = (
    <DropdownMenuItem onSelect={handlePreview}>
      <Eye className="size-4" />
      {isOpen ? "With my changes" : "See my shop"}
    </DropdownMenuItem>
  );
  const visitItem = (
    <DropdownMenuItem onSelect={visit}>
      <ExternalLink className="size-4" />
      As shoppers see it now
    </DropdownMenuItem>
  );

  return (
    <header className="flex items-center gap-2 border-b bg-card px-2 py-2 md:gap-3 md:px-4">
      <Button
        variant="ghost"
        className="size-10 shrink-0 p-0"
        onClick={() => router.push("/online-store")}
        aria-label="Back to Website"
      >
        <ArrowLeft className="size-5" />
      </Button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-semibold">
          <span className="hidden md:inline">{title}</span>
          <span className="md:hidden">{place}</span>
        </h1>
        <SaveState status={themeStatus.data} />
      </div>

      <div className="hidden shrink-0 gap-0.5 rounded-lg bg-muted p-1 md:flex">
        {BREAKPOINTS.map((bp) => {
          const Icon = bp.icon;
          const isActive = breakpoint === bp.id;
          return (
            <button
              key={bp.id}
              type="button"
              onClick={() => onBreakpointChange(bp.id)}
              aria-label={bp.label}
              aria-pressed={isActive}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              <span className="hidden lg:inline">{bp.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 md:flex-1">
        <Button
          variant="ghost"
          className="px-2 text-primary md:hidden"
          onClick={onPages}
        >
          Pages
        </Button>

        <div className="hidden md:block">
          {canPreview && canVisit ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" disabled={previewToken.isPending}>
                  {previewToken.isPending ? "Opening…" : "See my shop"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {previewItem}
                {visitItem}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : canPreview || canVisit ? (
            <Button
              variant="outline"
              disabled={previewToken.isPending}
              onClick={canVisit ? visit : handlePreview}
            >
              {previewToken.isPending ? "Opening…" : "See my shop"}
            </Button>
          ) : null}
        </div>

        <div data-tour="customiser-publish">
          <PublishConfirmDialog
            storeId={storeId}
            open={publishOpen}
            onOpenChange={setPublishOpen}
            firstTime={neverOpened}
          >
            <Button variant={isPaused ? "secondary" : "default"}>
              {neverOpened ? "Open my shop" : "Publish"}
            </Button>
          </PublishConfirmDialog>
        </div>

        {isPaused && (
          <Button onClick={handleOpenAgain} disabled={setOffline.isPending}>
            {setOffline.isPending ? "Opening…" : "Open my shop"}
          </Button>
        )}

        {canPreview || canVisit || isOpen ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={cn("size-9 p-0", !isOpen && "md:hidden")}
                aria-label="More actions"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <div className="md:hidden">
                {canPreview ? previewItem : null}
                {canVisit ? visitItem : null}
              </div>
              {isOpen ? (
                <DropdownMenuItem onSelect={() => setOfflineOpen(true)}>
                  Take my shop offline
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <ShopOfflineDialog
          storeId={storeId}
          open={offlineOpen}
          onOpenChange={setOfflineOpen}
        />
      </div>
    </header>
  );
}
