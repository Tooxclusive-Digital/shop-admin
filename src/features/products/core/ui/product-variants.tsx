"use client";

import { useState } from "react";
import { OptionsBuilderCard } from "./options-builder-card";
import { VariantsCard } from "./variants-card";
import { cn } from "@/lib/utils";
import { IconType } from "react-icons";
import { FiGrid, FiList } from "react-icons/fi";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { usePathname } from "next/navigation";

type Tab = "attributes" | "variations";

export function ProductVariants({ productId }: { productId: string }) {
  const [tab, setTab] = useState<Tab>("attributes");
  const pathname = usePathname();

  // This renders in two places: the standalone /variants route (reached
  // from Add Product step 2) and the "Attributes & Variations" tab on
  // the product page. Only the standalone route needs a back link — the
  // tab already sits under the product's own "Back to products".
  const isStandalone = pathname?.endsWith("/variants");

  return (
    <div className="space-y-6">
      {isStandalone && (
        <BackButton href={`/products/${productId}`} label="Back to product" />
      )}

      <PageHeader
        title="Product Variants"
        description="Add options, generate variants, then edit pricing, SKU and details."
      />

      {/* Tabs across the top rather than a sidebar. The sidebar took a
          quarter of the page, which is what forced the variants grid to
          be narrow enough that editing had to happen in a dialog. Across
          the top, Variations gets the full width and its columns fit. */}
      <div
        role="tablist"
        aria-label="Product variants"
        className="inline-flex rounded-full bg-muted p-1"
      >
        <TabButton
          active={tab === "attributes"}
          onClick={() => setTab("attributes")}
          icon={FiList}
        >
          Attributes
        </TabButton>

        <TabButton
          active={tab === "variations"}
          onClick={() => setTab("variations")}
          icon={FiGrid}
        >
          Variations
        </TabButton>
      </div>

      <div>
        {tab === "attributes" && <OptionsBuilderCard productId={productId} />}
        {tab === "variations" && <VariantsCard productId={productId} />}
      </div>
    </div>
  );
}

/** The same segmented pill used for Delivery/Pickup at checkout and the
 *  tax channel toggle, so a merchant meets one control, not three. */
function TabButton({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  icon?: IconType;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 rounded-full px-5 py-1.5 text-sm font-medium transition-all",
        active
          ? "bg-background text-foreground shadow-sm ring-1 ring-black/5"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {Icon && <Icon className="size-4" />}
      <span>{children}</span>
    </button>
  );
}
