"use client";

import { Badge } from "@/shared/ui/badge";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreThemeStatusWithId } from "../../core/hooks/use-store-theme-status";
import { useStoreThemeStatus } from "../../core/hooks/use-storefront-overrides";
import { getThemeLiveVariant } from "@/shared/lib/status-variants";

export function ThemeLiveBadge({
  storeId,
  onPublishClick,
}: {
  storeId: string;
  onPublishClick?: () => void;
}) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const q = useStoreThemeStatusWithId(session, axios, storeId);
  const status = useStoreThemeStatus(session, axios, storeId);

  const variant = getThemeLiveVariant({
    isLoading: q.isLoading,
    isError: q.isError,
    isLive: !!q.data?.hasPublishedTheme,
  });

  if (q.isLoading) {
    return <Badge variant={variant}>Checking…</Badge>;
  }

  if (q.isError) {
    return <Badge variant={variant}>Status unknown</Badge>;
  }

  if (status.data?.isPaused) return <Badge variant="muted">Offline</Badge>;

  if (q.data?.hasPublishedTheme) {
    return (
      <Badge variant={variant} className="gap-1.5">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
        </span>
        Live
      </Badge>
    );
  }

  return (
    <button
      type="button"
      onClick={onPublishClick}
      className="transition-transform hover:scale-105 active:scale-95"
    >
      <Badge variant={variant}>Not live</Badge>
    </button>
  );
}
