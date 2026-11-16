import {
  Banknote,
  CreditCard,
  Gift,
  Globe,
  Landmark,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * Each payment method's mark beside its name in payment lists: an icon in
 * its own colour, so cash, cards and transfers tell apart at a glance.
 * The label still comes from paymentMethodLabel.
 */
const TONES: Record<string, { Icon: LucideIcon; className: string }> = {
  bank_transfer: {
    Icon: Landmark,
    className: "text-violet-600 dark:text-violet-400",
  },
  cash: { Icon: Banknote, className: "text-emerald-600 dark:text-emerald-400" },
  pos: { Icon: CreditCard, className: "text-sky-600 dark:text-sky-400" },
  pos_machine: {
    Icon: CreditCard,
    className: "text-sky-600 dark:text-sky-400",
  },
  card_manual: {
    Icon: CreditCard,
    className: "text-sky-600 dark:text-sky-400",
  },
  gateway: { Icon: Globe, className: "text-teal-600 dark:text-teal-400" },
  store_credit: { Icon: Gift, className: "text-rose-600 dark:text-rose-400" },
};

export function paymentMethodTone(method: string | null | undefined) {
  return (
    TONES[String(method ?? "").toLowerCase()] ?? {
      Icon: Wallet,
      className: "text-muted-foreground",
    }
  );
}
