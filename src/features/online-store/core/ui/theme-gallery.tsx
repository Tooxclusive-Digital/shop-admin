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
import type { ThemeGalleryItem } from "../types/theme.type";

type Props = {
  session: Session | null;
  axios: AxiosInstance;
  storeId: string | null;
};

// A neutral page wireframe for a theme with no preview image yet.
const FALLBACK_PREVIEW_IMAGE = "/images/theme-placeholder.svg";

/**
 * Themes built around an appointments flow — their homepage, nav and
 * product pages are all booking-led, so they're unusable for a company
 * that doesn't have bookings turned on. Matched by theme key: there's
 * exactly one today, and the alternative (a flag on storefront_themes)
 * is a schema change for a single row.
 */
const BOOKING_THEME_KEYS = new Set(["andrea"]);

/** Shown on the locked card's pill — kept short; it sits inline with the
 * theme name, so a full sentence would crowd it out. The explanation
 * goes in the subtitle instead. */
const BOOKINGS_LOCK_PILL = "Requires bookings";
const BOOKINGS_LOCK_REASON =
  "Requires bookings \u2014 contact support to enable";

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
  const hasUnpublishedThemeChange =
    !!draftThemeId && draftThemeId !== publishedThemeId;

  // The store's current (draft) theme may be a hidden custom build
  // (showInGallery false) that never appears in themesQ.data — fetched
  // independently so we can always tell "this store is already on a
  // custom theme" apart from "nothing is selected yet", regardless of
  // gallery visibility.
  const activeThemeQ = useThemeById(session, axios, draftThemeId);
  const activeThemeIsCustom =
    !!activeThemeQ.data && activeThemeQ.data.showInGallery === false;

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
    const mapped = (themesQ.data ?? []).map((t) => {
      // A store already on a booking theme keeps it even if the
      // entitlement later goes away — same escape hatch premium gets,
      // so nobody is locked out of customising their own live theme.
      const needsBookings =
        BOOKING_THEME_KEYS.has(t.key) &&
        !bookingsEnabled &&
        t.id !== draftThemeId;

      return {
        id: t.id,
        name: t.displayName || t.key,
        description: needsBookings ? BOOKINGS_LOCK_REASON : (t.description ?? undefined),
        imageSrc: t.previewImageUrl || FALLBACK_PREVIEW_IMAGE,
        disabled: (t.isPremium && t.id !== draftThemeId) || needsBookings,
        needsBookings,
      };
    });

    if (!draftThemeId) return mapped;

    const activeIndex = mapped.findIndex((t) => t.id === draftThemeId);
    if (activeIndex <= 0) return mapped;

    const [active] = mapped.splice(activeIndex, 1);
    return [active, ...mapped];
  }, [themesQ.data, draftThemeId, bookingsEnabled]);

  // bookingsLoading is included so a booking theme never renders as
  // pickable for a beat before the entitlement resolves — a merchant
  // clicking in that window would switch to a theme they can't use.
  const isLoading =
    themeStatusQ.isLoading ||
    themesQ.isLoading ||
    activeThemeQ.isLoading ||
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

  // A store on a custom-built theme never sees other themes at all — no
  // Modave, no Venam, no switch option — so it can't be accidentally
  // (or deliberately, from this screen) reassigned away from its build.
  if (activeThemeIsCustom && activeThemeQ.data) {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">Store customisation</h2>
          <p className="text-sm text-muted-foreground">
            Edit logo, SEO, header, footer and homepage.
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
  // Split by reason: a booking theme isn't a purchase, so grouping it
  // under "Premium themes" would tell the merchant to go buy an upgrade
  // that wouldn't unlock it.
  const bookingLocked = themes.filter((t) => t.needsBookings);
  const premiumLocked = themes.filter((t) => t.disabled && !t.needsBookings);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">Store customisation</h2>
        <p className="text-sm text-muted-foreground">
          Pick a theme to start editing logo, SEO, header, footer and homepage.
        </p>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <div className="text-sm font-semibold">Available themes</div>

          {hasUnpublishedThemeChange && (
            <div className="flex items-center gap-2 rounded-lg border border-[#fdab3d]/25 bg-[#fdab3d]/10 px-3 py-2 dark:border-[#fdab3d]/30 dark:bg-[#fdab3d]/15">
              <Badge variant="warning">Not live yet</Badge>
              <span className="text-sm text-[#a15c00] dark:text-[#fdab3d]">
                Your theme choice won&apos;t appear on your storefront until
                you publish.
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
                  selected={draftThemeId === t.id}
                  onClick={() => handleSelect(t)}
                />
              ))}
            </div>
          )}
        </div>

        {bookingLocked.length > 0 && (
          <>
            <Separator />
            <div className="space-y-3">
              <div className="text-sm font-semibold">Booking themes</div>
              <p className="text-sm text-muted-foreground">
                These themes are built around appointments. Contact support
                to turn bookings on for your store.
              </p>
              <div className="grid grid-cols-2 gap-10 lg:grid-cols-3">
                {bookingLocked.map((t) => (
                  <ThemeCard
                    key={t.id}
                    title={t.name}
                    subtitle={t.description}
                    imageSrc={t.imageSrc}
                    lockedReason={BOOKINGS_LOCK_PILL}
                    disabled
                  />
                ))}
              </div>
            </div>
          </>
        )}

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
