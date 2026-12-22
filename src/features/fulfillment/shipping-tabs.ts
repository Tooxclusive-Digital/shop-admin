import type { FilterChip } from "@/shared/ui/filter-chips";

export type ShippingTab = "options" | "pickup";

export const SHIPPING_TAB_CHIPS: FilterChip<ShippingTab>[] = [
  { value: "options", label: "Shipping options" },
  { value: "pickup", label: "Pickup" },
];

export const SHIPPING_HREF = "/settings/shipping";
/** The shipping page with its Pickup tab open. */
export const PICKUP_LIST_HREF = `${SHIPPING_HREF}?tab=pickup`;
/** Where one pickup location is added or edited. */
export const PICKUP_FORM_HREF = `${SHIPPING_HREF}/pickup`;
