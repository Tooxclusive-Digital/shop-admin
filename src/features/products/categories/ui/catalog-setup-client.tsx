"use client";

import { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import PageHeader from "@/shared/ui/page-header";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { CategoriesClient } from "./category-client";
import { NewCollectionButton } from "./new-collection-button";
import { ColourPaletteClient } from "@/features/products/colors/ui/colour-palette-client";
import { NewColourButton } from "@/features/products/colors/ui/new-colour-button";

type Tab = "collections" | "colours";

const TABS: FilterChip<Tab>[] = [
  { value: "collections", label: "Collections" },
  { value: "colours", label: "Colours" },
];

/**
 * Collections and Colours, one page behind tabs.
 *
 * Both are catalogue setup a merchant visits once early on and rarely
 * again — group a collection, name the palette a variant picks from —
 * and neither justified its own row in a sidebar already being trimmed
 * down. Kept as two tabs rather than merged into one screen: the data
 * and the actions are unrelated, so combining the content itself would
 * have been confusing in a way sharing a door is not.
 *
 * The tab lives in the URL (?tab=) so a bookmark or a back button lands
 * on the one the merchant was using, not always on the first.
 */
export function CatalogSetupClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initial =
    searchParams.get("tab") === "colours" ? "colours" : "collections";
  const [tab, setTab] = useState<Tab>(initial);

  const onTabChange = (value: Tab) => {
    setTab(value);
    router.replace(`/collections?tab=${value}`, { scroll: false });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Collections & Colours"
        description="Group your products for browsing, and set the palette your colour variants pick from."
        tooltip="Collections group products for browsing on your storefront. Colours are the named shades your colour options pick from, so shoppers see the exact swatch."
      >
        {/* Each tab's create action lives up here, so it sits in the
            same spot whichever tab is open. */}
        {tab === "collections" ? <NewCollectionButton /> : <NewColourButton />}
      </PageHeader>

      <FilterChips<Tab> value={tab} onChange={onTabChange} chips={TABS} />

      {tab === "collections" ? <CategoriesClient /> : <ColourPaletteClient />}
    </div>
  );
}
