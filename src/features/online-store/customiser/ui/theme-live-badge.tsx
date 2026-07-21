"use client";

import { Badge } from "@/shared/ui/badge";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreThemeStatusWithId } from "../../core/hooks/use-store-theme-status";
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

  if (q.data?.hasPublishedTheme) {
    return <Badge variant={variant}>Live</Badge>;
  }

  return (
    <button type="button" onClick={onPublishClick}>
      <Badge variant={variant}>Not live</Badge>
    </button>
  );
}
