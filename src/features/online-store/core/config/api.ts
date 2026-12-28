import type { AxiosInstance } from "axios";
import { storefrontConfigRoutes } from "./routes";
import type {
  StorefrontConfigV1,
  StorefrontOverrideRow,
  StorefrontOverridesV1,
} from "../types/storefront.type";
import type { StorefrontThemeRow } from "../types/theme.type";

// ✅ NEW type
export type StoreThemeStatus = {
  storeId: string;
  requireTheme: boolean;
  isLive: boolean;
  /** Published, but taken offline by the merchant. */
  isPaused?: boolean;
  hasDraftChanges: boolean;
  publishedThemeId: string | null;
  draftThemeId: string | null;
  published: {
    exists: boolean;
    themeId: string | null;
    baseId: string | null;
    updatedAt: string | null;
    createdAt: string | null;
  };
  draft: {
    exists: boolean;
    themeId: string | null;
    baseId: string | null;
    updatedAt: string | null;
    createdAt: string | null;
  };
};

export async function fetchResolvedConfig(
  axios: AxiosInstance,
  storeId?: string
): Promise<StorefrontConfigV1> {
  const url = storefrontConfigRoutes.resolvedConfig(storeId);
  const res = await axios.get(url);
  return (res.data?.data ?? res.data) as StorefrontConfigV1;
}

export async function fetchPublishedOverride(
  axios: AxiosInstance,
  storeId: string
): Promise<StorefrontOverrideRow | null> {
  const res = await axios.get(
    storefrontConfigRoutes.publishedOverride(storeId)
  );
  return (res.data?.data ?? res.data ?? null) as StorefrontOverrideRow | null;
}

export async function upsertDraftOverrideApi(
  axios: AxiosInstance,
  storeId: string,
  payload: Partial<StorefrontOverridesV1> & {
    baseId?: string;
    themeId?: string | null;
  },
  accessToken?: string
): Promise<StorefrontOverrideRow> {
  const res = await axios.patch(
    storefrontConfigRoutes.upsertOverride(storeId),
    { status: "draft", ...payload },
    {
      headers: {
        Authorization: accessToken ? `Bearer ${accessToken}` : undefined,
      },
    }
  );
  return (res.data?.data ?? res.data) as StorefrontOverrideRow;
}

export async function publishDraftApi(
  axios: AxiosInstance,
  storeId: string,
  accessToken?: string
): Promise<{ ok: true }> {
  const res = await axios.post(
    storefrontConfigRoutes.publishDraft(storeId),
    {},
    {
      headers: {
        Authorization: accessToken ? `Bearer ${accessToken}` : undefined,
      },
    }
  );
  return (res.data?.data ?? res.data) as { ok: true };
}

export async function setShopOfflineApi(
  axios: AxiosInstance,
  storeId: string,
  paused: boolean,
): Promise<{ paused: boolean }> {
  const res = await axios.post(storefrontConfigRoutes.paused(storeId), {
    paused,
  });
  return (res.data?.data ?? res.data) as { paused: boolean };
}

// ✅ NEW fetcher
export async function fetchThemeStatus(
  axios: AxiosInstance,
  storeId: string
): Promise<StoreThemeStatus> {
  const res = await axios.get(storefrontConfigRoutes.themeStatus(storeId));
  return (res.data?.data ?? res.data) as StoreThemeStatus;
}

export async function fetchDraftPreviewToken(
  axios: AxiosInstance,
  storeId: string
): Promise<{ token: string }> {
  const res = await axios.get(storefrontConfigRoutes.previewToken(storeId));
  return (res.data?.data ?? res.data) as { token: string };
}

export async function fetchAvailableThemes(
  axios: AxiosInstance
): Promise<StorefrontThemeRow[]> {
  const res = await axios.get(storefrontConfigRoutes.listThemes());
  return (res.data?.data ?? res.data) as StorefrontThemeRow[];
}

export async function fetchThemeById(
  axios: AxiosInstance,
  themeId: string
): Promise<StorefrontThemeRow> {
  const res = await axios.get(storefrontConfigRoutes.getTheme(themeId));
  return (res.data?.data ?? res.data) as StorefrontThemeRow;
}
