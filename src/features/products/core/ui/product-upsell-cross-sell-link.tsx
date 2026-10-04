"use client";

import { useId, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { ShoppingBasket, TrendingUp } from "lucide-react";
import { ProductChoiceTile } from "./product-choice-tile";
import { ProductMultiSelect } from "./product-multi-select";

type LinkKind = "upsell" | "cross_sell";

const KINDS: Record<
  LinkKind,
  { icon: React.ReactNode; title: string; body: string; placeholder: string }
> = {
  upsell: {
    icon: <TrendingUp />,
    title: "Upsells",
    body: "Pricier alternatives or upgrades, suggested instead of this one.",
    placeholder: "Search upsell products...",
  },
  cross_sell: {
    icon: <ShoppingBasket />,
    title: "Cross-sells",
    body: "Products often bought together, suggested alongside this one.",
    placeholder: "Search cross-sell products...",
  },
};

/**
 * Upsells and cross-sells as two described tiles side by side, each
 * showing how many are linked; the chosen one's picker shows below.
 * Both pickers stay mounted, since the picker learns product names from
 * its search results and remounting it would forget them.
 */
export function ProductUpsellCrossSellLinks({
  searchEndpoint = "/api/catalog/products",
  className,
}: {
  searchEndpoint?: string;
  className?: string;
}) {
  const id = useId();
  const [kind, setKind] = useState<LinkKind>("upsell");
  const { control } = useFormContext();
  const [upsell, crossSell] = useWatch({
    control,
    name: ["links.upsell", "links.cross_sell"],
  }) as [string[] | undefined, string[] | undefined];
  const counts: Record<LinkKind, number> = {
    upsell: upsell?.length ?? 0,
    cross_sell: crossSell?.length ?? 0,
  };
  const kinds = Object.keys(KINDS) as LinkKind[];

  return (
    <div className={className ?? "space-y-4"}>
      <div
        role="tablist"
        aria-label="Linked products"
        className="grid grid-cols-2 gap-3"
      >
        {kinds.map((k) => (
          <ProductChoiceTile
            key={k}
            mode="tab"
            selected={kind === k}
            onSelect={() => setKind(k)}
            icon={KINDS[k].icon}
            title={KINDS[k].title}
            body={KINDS[k].body}
            count={counts[k]}
            controls={`${id}-${k}`}
          />
        ))}
      </div>
      {kinds.map((k) => (
        <div key={k} id={`${id}-${k}`} role="tabpanel" hidden={k !== kind}>
          <ProductMultiSelect
            name={`links.${k}`}
            placeholder={KINDS[k].placeholder}
            searchEndpoint={searchEndpoint}
          />
        </div>
      ))}
    </div>
  );
}
