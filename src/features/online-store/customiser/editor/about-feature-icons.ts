import {
  Award,
  BadgeCheck,
  Droplets,
  Flower2,
  Gem,
  HandHeart,
  Heart,
  Leaf,
  Paintbrush,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  Sun,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";

/**
 * Icons for about-page features. Keys are saved in the storefront config
 * and must match the storefront's set (client: features/About/blocks/
 * splits/about-split/feature-icons.tsx).
 */
export const ABOUT_FEATURE_ICONS = [
  { key: "leaf", label: "Leaf", Icon: Leaf },
  { key: "sparkles", label: "Sparkles", Icon: Sparkles },
  { key: "handHeart", label: "Care", Icon: HandHeart },
  { key: "brush", label: "Brush", Icon: Paintbrush },
  { key: "droplets", label: "Droplets", Icon: Droplets },
  { key: "shield", label: "Shield", Icon: ShieldCheck },
  { key: "gem", label: "Gem", Icon: Gem },
  { key: "sun", label: "Sun", Icon: Sun },
  { key: "flower", label: "Flower", Icon: Flower2 },
  { key: "heart", label: "Heart", Icon: Heart },
  { key: "star", label: "Star", Icon: Star },
  { key: "award", label: "Award", Icon: Award },
  { key: "users", label: "People", Icon: Users },
  { key: "truck", label: "Delivery", Icon: Truck },
  { key: "badge", label: "Verified", Icon: BadgeCheck },
  { key: "smile", label: "Smile", Icon: Smile },
] as const satisfies readonly {
  key: string;
  label: string;
  Icon: LucideIcon;
}[];

export type AboutFeatureIcon = (typeof ABOUT_FEATURE_ICONS)[number]["key"];

export type AboutFeature = {
  icon?: AboutFeatureIcon;
  /** The merchant's own icon image, used instead of `icon` when set. */
  iconSrc?: string;
  text: string;
};

export const iconFor = (key?: string) =>
  ABOUT_FEATURE_ICONS.find((i) => i.key === key)?.Icon ?? null;
