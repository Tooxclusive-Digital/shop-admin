"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

import { Separator } from "@/shared/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { toast } from "sonner";

import { Badge } from "@/shared/ui/badge";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { ThemeCard } from "./theme-card";
import { ThemeGallerySkeleton } from "./theme-gallery-skeleton";
import {
  useStoreThemeStatus,
  useAvailableThemes,
  useThemeById,
  useUpsertDraftOverride,
} from "../hooks/use-storefront-overrides";
import type { StorefrontThemeRow, ThemeGalleryItem } from "../types/theme.type";

type Props = {
  session: Session | null;
  axios: AxiosInstance;
  storeId: string | null;
};

// A neutral page wireframe for a theme with no preview image yet.
const FALLBACK_PREVIEW_IMAGE = "/images/theme-placeholder.svg";

/**
 * Themes built around an appointments flow: their homepage, nav and
 * service pages are booking-led. A store that takes bookings is offered
 * only these, and a store that doesn't is offered none of them. Bookings
 * are switched on per store in Store settings. Matched by theme key.
 * (Andrea is Emilia Duncan's own, hidden from the gallery altogether.)
 */
// Suku and Asiko, by the keys of their first names (Calla, Clair de Lune).
const BOOKING_THEME_KEYS = new Set(["calla", "clair"]);

/**
 * General themes no longer offered to other stores. They are hidden from
 * the gallery like a custom build, but a store on one isn't tied to it:
 * it keeps the theme and can move to any other. Matched by theme key.
 */
const RETIRED_THEME_KEYS = new Set(["modave", "venam"]);

const isRetired = (t: StorefrontThemeRow) =>
  !t.showInGallery && RETIRED_THEME_KEYS.has(t.key);

export function ThemeGallery({ session, axios, storeId }: Props) {
  const router = useRouter();

  const { bookingsEnabled, isLoading: bookingsLoading } = useBookingsEnabled();

  const themeStatusQ = useStoreThemeStatus(session, axios, storeId ?? "");
  const themesQ = useAvailableThemes(session, axios);
  const switchTheme = useUpsertDraftOverride(session, axios, storeId ?? "");

  // "Selected" reflects the DRAFT theme (what the merchant is actively
  // working with / just picked) — the published theme only matters for
  // the "not live yet" indicator below. Otherwise switching to a new
  // theme would show no visible change until Publish, which is confusing.
  const draftThemeId = themeStatusQ.data?.draftThemeId ?? null;
  const publishedThemeId = themeStatusQ.data?.publishedThemeId ?? null;
  // A shop that has never opened already shows its draft to visitors.
  const hasUnpublishedThemeChange =
    !!publishedThemeId && !!draftThemeId && draftThemeId !== publishedThemeId;

  // The store's current (draft) theme may be a hidden custom build
  // (showInGallery false) that never appears in themesQ.data — fetched
  // independently so we can always tell "this store is already on a
  // custom theme" apart from "nothing is selected yet", regardless of
  // gallery visibility.
  const activeThemeQ = useThemeById(session, axios, draftThemeId);
  const activeThemeIsCustom =
    !!activeThemeQ.data &&
    activeThemeQ.data.showInGallery === false &&
    !isRetired(activeThemeQ.data);

  // The live theme too: a store trying another one can still go back to a
  // retired theme until it publishes the new one.
  const liveThemeQ = useThemeById(session, axios, publishedThemeId);

  // Global storefront_themes rows (companyId null) are candidates for
  // every store; deactivating one (isActive=false) removes it here — the
  // listThemes(activeOnly) query already filters it out, so there's
  // nothing else to wire for the "turn a theme off" switch.
  //
  // The backend returns these ordered alphabetically by key, which has
  // nothing to do with what the store is actually using — sort the
  // store's current (draft) theme to the front so merchants immediately
  // see their active theme instead of it landing wherever its name falls
  // in the alphabet.
  const themes = useMemo<ThemeGalleryItem[]>(() => {
    const kept = [activeThemeQ.data, liveThemeQ.data].flatMap((t) =>
      t && isRetired(t) ? [t] : [],
    );
    const byId = new Map(
      [...kept, ...(themesQ.data ?? [])].map((t) => [t.id, t]),
    );

    const mapped = [...byId.values()]
      // A store that takes bookings sees only the booking themes, and one
      // that doesn't sees none of them. The themes it's on always stay,
      // so nobody is locked out of customising what's live.
      .filter(
        (t) =>
          t.id === draftThemeId ||
          t.id === publishedThemeId ||
          (bookingsEnabled
            ? BOOKING_THEME_KEYS.has(t.key)
            : !BOOKING_THEME_KEYS.has(t.key)),
      )
      .map((t) => ({
        id: t.id,
        name: t.displayName || t.key,
        description: isRetired(t)
          ? "Only stores already using this theme can keep it."
          : (t.description ?? undefined),
        imageSrc: t.previewImageUrl || FALLBACK_PREVIEW_IMAGE,
        demoUrl: t.demoUrl ?? undefined,
        disabled: t.isPremium && t.id !== draftThemeId,
      }));

    if (!draftThemeId) return mapped;

    const activeIndex = mapped.findIndex((t) => t.id === draftThemeId);
    if (activeIndex <= 0) return mapped;

    const [active] = mapped.splice(activeIndex, 1);
    return [active, ...mapped];
  }, [
    themesQ.data,
    activeThemeQ.data,
    liveThemeQ.data,
    draftThemeId,
    publishedThemeId,
    bookingsEnabled,
  ]);

  // bookingsLoading is included so booking themes don't appear or vanish
  // a beat after the page draws.
  const isLoading =
    themeStatusQ.isLoading ||
    themesQ.isLoading ||
    activeThemeQ.isLoading ||
    liveThemeQ.isLoading ||
    bookingsLoading;
  const error =
    (themeStatusQ.error as Error | null)?.message ??
    (themesQ.error as Error | null)?.message;

  if (isLoading) return <ThemeGallerySkeleton />;

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Couldn&apos;t load storefront customisation</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  // A store on a custom-built theme never sees other themes at all, and
  // has no switch option, so it can't be accidentally (or deliberately,
  // from this screen) reassigned away from its build.
  if (activeThemeIsCustom && activeThemeQ.data) {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">Store customisation</h2>
          <p className="text-sm text-muted-foreground">
            Change your logo, colour, photos and words.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-2 lg:grid-cols-3">
          <ThemeCard
            title={activeThemeQ.data.displayName || activeThemeQ.data.key}
            subtitle="Custom-built theme for this store"
            imageSrc={
              activeThemeQ.data.previewImageUrl || FALLBACK_PREVIEW_IMAGE
            }
            selected
            onClick={() => router.push(`/customiser`)}
          />
        </div>
      </div>
    );
  }

  const handleSelect = (theme: ThemeGalleryItem) => {
    if (switchTheme.isPending) return;

    if (theme.id === draftThemeId) {
      router.push(`/customiser`);
      return;
    }

    switchTheme.mutate(
      { themeId: theme.id },
      {
        onSuccess: () => {
          toast.success(`Switched to ${theme.name}`);
          router.push(`/customiser`);
        },
        onError: (err: unknown) => {
          const message =
            err instanceof Error ? err.message : "Couldn't switch theme";
          toast.error(message);
        },
      },
    );
  };

  const selectable = themes.filter((t) => !t.disabled);
  const premiumLocked = themes.filter((t) => t.disabled);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">Store customisation</h2>
        <p className="text-sm text-muted-foreground">
          Pick a design to start with. You can change its logo, colour, photos and words.
        </p>
      </div>

      <div data-tour="theme-gallery" className="space-y-6">
        <div className="space-y-3">
          <div className="text-sm font-semibold">Available themes</div>

          {hasUnpublishedThemeChange && (
            <div className="flex items-center gap-2 rounded-lg border border-[#fdab3d]/25 bg-[#fdab3d]/10 px-3 py-2 dark:border-[#fdab3d]/30 dark:bg-[#fdab3d]/15">
              <Badge variant="warning">Not live yet</Badge>
              <span className="text-sm text-[#a15c00] dark:text-[#fdab3d]">
                Your theme choice won&apos;t appear on your storefront until you
                publish.
              </span>
            </div>
          )}

          {selectable.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No themes are available right now.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {selectable.map((t) => (
                <ThemeCard
                  key={t.id}
                  title={t.name}
                  subtitle={t.description}
                  imageSrc={t.imageSrc}
                  demoUrl={t.demoUrl}
                  selected={draftThemeId === t.id}
                  onClick={() => handleSelect(t)}
                />
              ))}
            </div>
          )}
        </div>

        {premiumLocked.length > 0 && (
          <>
            <Separator />
            <div className="space-y-3">
              <div className="text-sm font-semibold">Premium themes</div>
              <div className="grid grid-cols-2 gap-10 lg:grid-cols-3">
                {premiumLocked.map((t) => (
                  <ThemeCard
                    key={t.id}
                    title={t.name}
                    subtitle={t.description}
                    imageSrc={t.imageSrc}
                    demoUrl={t.demoUrl}
                    disabled
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
