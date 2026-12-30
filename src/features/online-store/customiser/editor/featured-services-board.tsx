/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { LabeledInput } from "../helpers/helpers";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { Button } from "@/shared/ui/button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useServices } from "@/features/booking/services/hooks/use-services";

/**
 * Merchant-curated "Services & Pricing" homepage teaser — the replacement
 * for the old static pricingCards.tiers. Unlike categoryShowcase (one
 * section per featured category), this is a single section holding a
 * list of picks, since it's one "Services & Pricing" block showing
 * several services together.
 */

const MAX_SERVICES = 8;

type FeaturedServicePick = { serviceId: string; serviceSlug: string };

type FeaturedServicesSection = {
  type: "featuredServices";
  enabled?: boolean;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
  services: FeaturedServicePick[];
};

export function FeaturedServicesBoard({
  sections,
  autosaveSections,
}: {
  sections: any[];
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { services: catalog, isLoading: servicesLoading } = useServices(
    session,
    activeStoreId,
  );

  const [flashId, setFlashId] = React.useState<string | null>(null);

  const idx = sections.findIndex((s) => s?.type === "featuredServices");
  const section: FeaturedServicesSection | null =
    idx >= 0 ? sections[idx] : null;
  const picks = section?.services ?? [];

  function ensureSectionThenPatch(
    changes: Partial<FeaturedServicesSection>,
    opts?: { debounceMs?: number },
  ) {
    if (idx >= 0) {
      const next = sections.map((s, i) =>
        i === idx ? { ...s, ...changes } : s,
      );
      autosaveSections(next, opts);
      return;
    }

    const newSection: FeaturedServicesSection = {
      type: "featuredServices",
      enabled: true,
      eyebrow: "",
      title: "Services & Pricing",
      subtitle: "",
      ctaLabel: "View All Services",
      ctaHref: "/services",
      services: [],
      ...changes,
    };
    autosaveSections([...sections, newSection], { debounceMs: 0, ...opts });
  }

  function addService() {
    const firstAvailable = catalog.find(
      (c) => !picks.some((p: FeaturedServicePick) => p.serviceId === c.id),
    );
    if (!firstAvailable) return;

    const nextPicks = [
      ...picks,
      { serviceId: firstAvailable.id, serviceSlug: firstAvailable.slug },
    ];
    ensureSectionThenPatch({ services: nextPicks }, { debounceMs: 0 });
  }

  function removeService(serviceId: string) {
    ensureSectionThenPatch(
      {
        services: picks.filter(
          (p: FeaturedServicePick) => p.serviceId !== serviceId,
        ),
      },
      { debounceMs: 0 },
    );
  }

  function changeService(serviceId: string, nextServiceId: string) {
    const next = catalog.find((c) => c.id === nextServiceId);
    if (!next) return;
    ensureSectionThenPatch({
      services: picks.map((p: FeaturedServicePick) =>
        p.serviceId === serviceId
          ? { serviceId: next.id, serviceSlug: next.slug }
          : p,
      ),
    });
  }

  function move(serviceId: string, dir: -1 | 1) {
    const i = picks.findIndex(
      (p: FeaturedServicePick) => p.serviceId === serviceId,
    );
    const swapIndex = i + dir;
    if (i < 0 || swapIndex < 0 || swapIndex >= picks.length) return;
    const next = [...picks];
    [next[i], next[swapIndex]] = [next[swapIndex], next[i]];
    ensureSectionThenPatch({ services: next }, { debounceMs: 0 });
    setFlashId(serviceId);
    window.setTimeout(
      () => setFlashId((k) => (k === serviceId ? null : k)),
      500,
    );
  }

  const atLimit = picks.length >= MAX_SERVICES;
  const noServicesAtAll = !servicesLoading && catalog.length === 0;
  const noServicesLeft =
    !servicesLoading &&
    catalog.length > 0 &&
    catalog.every((c) =>
      picks.some((p: FeaturedServicePick) => p.serviceId === c.id),
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="mt-1 text-xs text-muted-foreground">
            Feature specific bookable services on your homepage
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={
            atLimit || servicesLoading || noServicesLeft || noServicesAtAll
          }
          onClick={addService}
        >
          <Plus className="size-4" />
          Add
        </Button>
      </div>

      {noServicesAtAll && (
        <p className="text-[12px] text-muted-foreground">
          You don&apos;t have any services yet — create one in Bookings →
          Services, then come back here to feature it on your homepage.
        </p>
      )}

      {section && (
        <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
          <LabeledInput
            label="Small words above the title"
            value={section.eyebrow ?? ""}
            onChange={(v) => ensureSectionThenPatch({ eyebrow: v })}
          />
          <LabeledInput
            label="Title"
            value={section.title ?? ""}
            onChange={(v) => ensureSectionThenPatch({ title: v })}
          />
          <LabeledInput
            label="Line under it"
            value={section.subtitle ?? ""}
            onChange={(v) => ensureSectionThenPatch({ subtitle: v })}
          />
          <LabeledInput
            label="Words on the button"
            value={section.ctaLabel ?? ""}
            onChange={(v) => ensureSectionThenPatch({ ctaLabel: v })}
          />
        </div>
      )}

      {picks.map((pick: FeaturedServicePick, i: number) => {
        const service = catalog.find((c) => c.id === pick.serviceId);

        return (
          <motion.div
            key={pick.serviceId}
            layout
            transition={{ type: "spring", stiffness: 500, damping: 38 }}
            className={cn(
              "space-y-3 rounded-lg border border-l-4 border-l-indigo-400 bg-card p-3.5 transition-[box-shadow,border-color] duration-300",
              flashId === pick.serviceId
                ? "ring-2 ring-primary/40 shadow-md"
                : "shadow-sm",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="text-sm font-semibold">
                {service?.name ?? "…"}
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-1.5 text-blue-600 transition-colors hover:bg-blue-50 active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                      disabled={i === 0}
                      onClick={() => move(pick.serviceId, -1)}
                      aria-label="Move up"
                    >
                      <ChevronUp className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Move up on the page</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-1.5 text-blue-600 transition-colors hover:bg-blue-50 active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                      disabled={i === picks.length - 1}
                      onClick={() => move(pick.serviceId, 1)}
                      aria-label="Move down"
                    >
                      <ChevronDown className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Move down on the page</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-1.5 text-red-600 transition-colors hover:bg-red-50 active:scale-90"
                      onClick={() => removeService(pick.serviceId)}
                      aria-label="Take off the page"
                    >
                      <X className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Take off the page</TooltipContent>
                </Tooltip>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium">Service</div>
              <select
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                value={pick.serviceId}
                onChange={(e) => changeService(pick.serviceId, e.target.value)}
              >
                {catalog
                  .filter(
                    (c) =>
                      c.id === pick.serviceId ||
                      !picks.some(
                        (p: FeaturedServicePick) => p.serviceId === c.id,
                      ),
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
          </motion.div>
        );
      })}

      {atLimit && (
        <p className="text-[12px] text-muted-foreground">
          You&apos;ve reached the limit of {MAX_SERVICES} featured services.
          Remove one to add a different service.
        </p>
      )}
    </div>
  );
}
