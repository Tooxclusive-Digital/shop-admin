"use client";

import * as React from "react";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { useAutosaveDraft } from "../context/autosave-context";
import { LabeledSwitch, Panel } from "../helpers/helpers";
import {
  departmentSettings,
  useShopDepartments,
  type Department,
} from "../hooks/use-shop-departments";
import type { DraftState } from "../types/customiser.type";
import type {
  ResolvedStorefrontConfig,
  ShopDepartment,
} from "../types/storefront-config.types";
import { Fold, PictureField, PicturePicker } from "./board-parts";

/** The bed theme's shop page: which departments it shows, and their photos. */
export function ShopPageEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();
  const { departments, isLoading } = useShopDepartments();

  const set = (slug: string, changes: ShopDepartment) => {
    setDraft((d) => ({
      ...d,
      shopDepartments: {
        ...d.shopDepartments,
        [slug]: { ...d.shopDepartments?.[slug], ...changes },
      },
    }));
    autosave(
      {
        pages: { collections: { shop: { departments: { [slug]: changes } } } },
      },
      { debounceMs: 500 },
    );
  };

  const card = (d: Department) => {
    const now = departmentSettings(resolved, draft, d.slug);
    const own = now.photo?.src;
    return (
      <Fold
        key={d.slug}
        title={d.name}
        description={
          now.hidden
            ? "Not on the shop page"
            : own
              ? "Your own photo"
              : undefined
        }
      >
        <LabeledSwitch
          label="Show on the shop page"
          description={
            now.hidden
              ? "Its products are still in the shop and in search."
              : "On the board at the top, and in a section of its own."
          }
          checked={!now.hidden}
          onCheckedChange={(v) => set(d.slug, { hidden: !v })}
        />
        {now.hidden ? null : (
          <PictureField
            label="Photo"
            hint="A tall or square photo works best. It is cut to fit beside the products."
            picture={{ src: own ?? d.photo ?? "" }}
            alt={d.name}
            onChange={(photo) => set(d.slug, { photo })}
          />
        )}
        {own && !now.hidden ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => set(d.slug, { photo: null })}
          >
            Use the usual photo
          </Button>
        ) : null}
      </Fold>
    );
  };
  const alone = departments.filter((d) => !d.holds.length);

  return (
    <PicturePicker>
      <div className="space-y-6">
        <Panel
          title="Departments"
          description="Your main categories, in their own order. Each gets a photo and a few of its products."
        >
          <div className="space-y-2 pt-3">
            {isLoading
              ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)
              : departments.filter((d) => d.holds.length).map(card)}
          </div>
        </Panel>
        {alone.length ? (
          <Panel
            title="Categories that stand alone"
            description="These come last, and only if they have a product that isn't in another department. So a best sellers category doesn't repeat what is above it."
          >
            <div className="space-y-2 pt-3">{alone.map(card)}</div>
          </Panel>
        ) : null}
      </div>
    </PicturePicker>
  );
}
