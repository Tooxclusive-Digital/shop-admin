import {
  CreditCard,
  Gift,
  Info,
  RotateCcw,
  Store,
  Truck,
  type LucideIcon,
} from "lucide-react";
import type { ProductNoteIcon } from "../types/storefront-config.types";

/**
 * Icons for the lines under the Add to bag button. Keys are saved in the
 * storefront config and must match the storefront's set (client:
 * themes/adire/product-page/notes.tsx).
 */
export const PRODUCT_NOTE_ICONS: {
  key: ProductNoteIcon;
  label: string;
  Icon: LucideIcon;
}[] = [
  { key: "delivery", label: "Delivery", Icon: Truck },
  { key: "pickup", label: "Pickup", Icon: Store },
  { key: "returns", label: "Returns", Icon: RotateCcw },
  { key: "payment", label: "Payment", Icon: CreditCard },
  { key: "gift", label: "Gift", Icon: Gift },
  { key: "info", label: "Information", Icon: Info },
];
