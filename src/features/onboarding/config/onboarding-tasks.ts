import {
  CalendarClock,
  CreditCard,
  Scissors,
  Palette,
  Truck,
  Package,
  Receipt,
  type LucideIcon,
} from "lucide-react";
import { OnboardingTaskKey } from "../types/onboarding.types";

export const onboardingTaskLabels: Record<
  OnboardingTaskKey,
  { label: string; description: string; url: string; icon: LucideIcon }
> = {
  payment_setup: {
    label: "Set up payments",
    description: "Enable payment methods so customers can pay at checkout.",
    url: "/settings/payment-methods",
    icon: CreditCard,
  },

  online_store_customization: {
    label: "Open your shop",
    description:
      "Choose a theme, add your logo, then press Open my shop. Until then visitors can look, but not buy.",
    url: "/online-store",
    icon: Palette,
  },

  shipping_setup: {
    label: "Set up shipping",
    description:
      "Add delivery options and fees customers can choose at checkout.",
    url: "/settings/shipping",
    icon: Truck,
  },

  products_added: {
    label: "Add your first products",
    description: "Create products with prices and images to start selling.",
    url: "/products?tab=products",
    icon: Package,
  },

  services_added: {
    label: "Add your first service",
    description: "List what you offer, with prices and how long each takes.",
    url: "/bookings/services",
    icon: Scissors,
  },

  availability_set: {
    label: "Set your availability",
    description: "Tell us the hours you work so clients can book you.",
    url: "/bookings/schedule",
    icon: CalendarClock,
  },

  tax_review: {
    label: "Review your tax settings",
    description: "Add tax rates so checkout totals are calculated correctly.",
    url: "/settings/tax-settings",
    icon: Receipt,
  },
};
