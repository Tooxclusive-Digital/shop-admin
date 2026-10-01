"use client";

import { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { PiFolders, PiPalette } from "react-icons/pi";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import { CategoriesClient } from "./category-client";
import { NewCollectionButton } from "./new-collection-button";
import { ColourPaletteClient } from "@/features/products/colors/ui/colour-palette-client";

type Tab = "collections" | "colours";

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
  const initial = searchParams.get("tab") === "colours" ? "colours" : "collections";
  const [tab, setTab] = useState<Tab>(initial);

  const onTabChange = (value: string) => {
    setTab(value as Tab);
    router.replace(`/collections?tab=${value}`, { scroll: false });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Collections & Colours"
        description="Group your products for browsing, and set the palette your colour variants pick from."
        tooltip="Collections group products for browsing on your storefront. Colours are the named shades your colour options pick from, so shoppers see the exact swatch."
      >
        {tab === "collections" ? <NewCollectionButton /> : null}
      </PageHeader>

      <Tabs value={tab} onValueChange={onTabChange}>
        <TabsList>
          <TabsTrigger value="collections" className="gap-2">
            <PiFolders className="size-4" aria-hidden />
            Collections
          </TabsTrigger>
          <TabsTrigger value="colours" className="gap-2">
            <PiPalette className="size-4" aria-hidden />
            Colours
          </TabsTrigger>
        </TabsList>

        <TabsContent value="collections" className="mt-4">
          <CategoriesClient />
        </TabsContent>
        <TabsContent value="colours" className="mt-4">
          <ColourPaletteClient />
        </TabsContent>
      </Tabs>
    </div>
  );
}
