/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { Plus, Trash2 } from "lucide-react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useServices } from "@/features/booking/services/hooks/use-services";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import {
  ProductPicker,
  ProductThumb,
} from "@/features/marketing/campaigns/email-builder/ui/product-picker";
import { LabeledInput, LabeledSwitch } from "../helpers/helpers";
import { TextField } from "./board-parts";
import { ImageField } from "./image-field";
import { productLabel, type SavedProduct } from "./product-field";
import { useSection, type SaveSections } from "./use-section";

const TYPE = "getTheLook";
const MAX_PRODUCTS = 4;
const NOW = { debounceMs: 0 };

type LookItem = SavedProduct & { note?: string };

/**
 * Get the look (Suku): one service and the products that go with it, with a
 * button that books the service and puts the products in the basket.
 */
export function GetTheLookBoard({
  sections,
  autosaveSections,
}: {
  sections: any[];
  autosaveSections: SaveSections;
}) {
  const { bookingsEnabled } = useBookingsEnabled();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { services, isLoading } = useServices(session, activeStoreId);
  const { section, patch } = useSection(sections, TYPE, autosaveSections);
  if (!bookingsEnabled) return null;

  const bookable = services.filter((s) => s.isActive && s.isBookableOnline);
  const service = bookable.find((s) => s.slug === section?.serviceSlug);
  const items: LookItem[] = Array.isArray(section?.items) ? section.items : [];
  const photo = section?.image?.src || service?.imageUrl;
  const missing = !service
    ? "Shows once you choose a service."
    : !items.length
      ? "Shows once you add a product."
      : !photo
        ? "Shows once you choose a photo. This service has none."
        : undefined;

  // Goes in after the services, where the design has it.
  const add = () => {
    const after = sections.findIndex((s) => s?.type === "servicesMenu") + 1;
    const next = [...sections];
    next.splice(after, 0, {
      type: TYPE,
      enabled: true,
      title: "Get the look, and keep it",
      subtitle: "",
      items: [],
    });
    autosaveSections(next, NOW);
  };

  const setItems = (next: LookItem[], opts?: { debounceMs?: number }) =>
    patch({ items: next }, opts);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Get the look</div>
          <div className="mt-1 text-xs text-muted-foreground">
            A service and the products that go with it, booked and added to the
            basket together
          </div>
        </div>
        {section ? null : (
          <Button type="button" size="sm" variant="secondary" onClick={add}>
            <Plus className="size-4" />
            Add
          </Button>
        )}
      </div>

      {section ? (
        <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
          <LabeledSwitch
            label="Show on homepage"
            description={isLoading ? undefined : missing}
            checked={section.enabled !== false}
            onCheckedChange={(v) => patch({ enabled: v }, NOW)}
          />
          {section.enabled !== false ? (
            <>
              <LabeledInput
                label="Title"
                value={section.title ?? ""}
                placeholder="Get the look"
                onChange={(v) => patch({ title: v })}
              />
              <TextField
                label="Text"
                value={section.subtitle ?? ""}
                placeholder="Why these products go with this service, in a sentence or two."
                onChange={(v) => patch({ subtitle: v })}
              />

              <div className="space-y-1.5">
                <div className="text-xs font-medium">Service</div>
                {!isLoading && !bookable.length ? (
                  <div className="text-[12px] text-muted-foreground">
                    Add a service customers can book online in Bookings ›
                    Services, then choose it here.
                  </div>
                ) : (
                  <Select
                    value={service?.slug ?? ""}
                    disabled={isLoading}
                    onValueChange={(slug) => patch({ serviceSlug: slug }, NOW)}
                  >
                    <SelectTrigger className="w-full" aria-label="Service">
                      <SelectValue placeholder="Choose a service" />
                    </SelectTrigger>
                    <SelectContent>
                      {bookable.map((s) => (
                        <SelectItem key={s.id} value={s.slug}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <ImageField
                label={
                  service?.imageUrl
                    ? "Photo (optional, the service's own shows otherwise)"
                    : "Photo"
                }
                image={section.image}
                alt={service?.name ?? "Get the look"}
                folder="homepage"
                tag="get-the-look"
                description="Get the look photo"
                onChange={(image) => patch({ image }, NOW)}
              />

              <div className="space-y-2">
                <div className="text-xs font-medium">Products</div>
                {items.map((it, k) => (
                  <div
                    key={it.productSlug}
                    className="space-y-2 rounded-md border bg-background p-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <ProductThumb
                        imageUrl={it.productImage}
                        name={productLabel(it)}
                      />
                      <span className="min-w-0 flex-1 truncate text-sm">
                        {productLabel(it)}
                      </span>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        aria-label={`Remove ${productLabel(it)}`}
                        onClick={() =>
                          setItems(
                            items.filter((_, x) => x !== k),
                            NOW,
                          )
                        }
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    <LabeledInput
                      label="Note"
                      value={it.note ?? ""}
                      placeholder="Optional, e.g. A few drops, twice a week"
                      onChange={(v) =>
                        setItems(
                          items.map((x, i) =>
                            i === k ? { ...x, note: v } : x,
                          ),
                        )
                      }
                    />
                  </div>
                ))}
                {items.length < MAX_PRODUCTS ? (
                  <ProductPicker
                    storeId={activeStoreId}
                    onPick={(p) => {
                      if (items.some((it) => it.productSlug === p.slug)) return;
                      setItems(
                        [
                          ...items,
                          {
                            productSlug: p.slug,
                            productName: p.name,
                            productImage: p.imageUrl ?? "",
                            note: "",
                          },
                        ],
                        NOW,
                      );
                    }}
                  >
                    <Button type="button" size="sm" variant="outline">
                      <Plus className="size-4" />
                      Add product
                    </Button>
                  </ProductPicker>
                ) : null}
                <div className="text-[12px] text-muted-foreground">
                  A product with sizes or colours to choose is shown, but
                  customers add it from its own page.
                </div>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
