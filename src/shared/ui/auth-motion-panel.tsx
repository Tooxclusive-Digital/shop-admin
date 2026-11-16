"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Banknote,
  CreditCard,
  Globe,
  MessageCircle,
  Store,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Alert = {
  icon: LucideIcon;
  /** green: money in. amber: needs a look. Everything else stays neutral. */
  tone: "money" | "warning" | "neutral";
  title: string;
  detail: string;
  amount?: string;
};

// The moments that tell a merchant their business is working — a transfer
// landing, an order on WhatsApp, a sale at the shop — shown as the alerts
// they'd see in SalesCenta, rather than a carousel of feature names.
// Illustrative sample activity, not real data.
const ALERTS: Alert[] = [
  {
    icon: Banknote,
    tone: "money",
    title: "Payment received",
    detail: "Bank transfer from Adaeze Okafor",
    amount: "₦45,000",
  },
  {
    icon: MessageCircle,
    tone: "neutral",
    title: "New order on WhatsApp",
    detail: "3 items for Tunde Bakare",
    amount: "₦18,500",
  },
  {
    icon: Store,
    tone: "money",
    title: "Sale at your Lekki shop",
    detail: "Paid by card at the counter",
    amount: "₦7,200",
  },
  {
    icon: TriangleAlert,
    tone: "warning",
    title: "Running low",
    detail: "Ankara wrap dress, 2 left",
  },
  {
    icon: Globe,
    tone: "neutral",
    title: "New order from your website",
    detail: "Delivery to Wuse, Abuja",
    amount: "₦32,000",
  },
  {
    icon: CreditCard,
    tone: "money",
    title: "Card payment confirmed",
    detail: "Order #1042 is paid",
    amount: "₦12,500",
  },
];

const VISIBLE = 5;
const EVERY_MS = 3200;
// Relative times for the stack, newest first — position, not real clocks.
const AGES = ["Just now", "2 min ago", "6 min ago", "11 min ago", "18 min ago"];

const toneClass: Record<Alert["tone"], string> = {
  money: "bg-emerald-50 text-emerald-600",
  warning: "bg-amber-50 text-amber-600",
  neutral: "bg-primary/10 text-primary",
};

function AlertCard({ alert, age }: { alert: Alert; age: string }) {
  const Icon = alert.icon;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-background p-4 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.45)]">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl [&_svg]:size-5",
          toneClass[alert.tone],
        )}
      >
        <Icon aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-sm font-semibold text-foreground">
            {alert.title}
          </p>
          <span className="shrink-0 text-[12px] text-muted-foreground">
            {age}
          </span>
        </div>
        <div className="mt-0.5 flex items-baseline justify-between gap-3">
          <p className="truncate text-[14px] text-muted-foreground">
            {alert.detail}
          </p>
          {alert.amount && (
            <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
              {alert.amount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The right half of the sign-in screens: a brand-blue panel with a slow
 * feed of sample sales alerts. One gentle motion — a new alert arrives
 * every few seconds and the oldest leaves — and none at all for people who
 * have asked their system for reduced motion.
 */
export function AuthMotionPanel() {
  const reduceMotion = useReducedMotion();
  // `tick` counts arrivals; each alert keeps the key it arrived with, so
  // AnimatePresence animates only the newcomer and the one leaving.
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => setTick((t) => t + 1), EVERY_MS);
    return () => clearInterval(id);
  }, [reduceMotion]);

  const stack = Array.from({ length: VISIBLE }, (_, i) => {
    const arrival = tick - i;
    const alert =
      ALERTS[((arrival % ALERTS.length) + ALERTS.length) % ALERTS.length];
    return { key: arrival, alert, age: AGES[i] };
  });

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-primary px-12 pt-12 text-primary-foreground xl:px-16 xl:pt-16">
      {/* Fills the panel. Only the paragraph keeps a reading-width cap —
          past ~70 characters a line gets hard to follow. */}
      <div className="w-full max-w-2xl">
        <h2 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance xl:text-6xl">
          Every sale, in one place.
        </h2>
        <p className="mt-5 max-w-xl text-base text-primary-foreground/75 xl:text-lg">
          Orders and payments from your website, WhatsApp, Instagram and your
          shop counter land in SalesCenta as they happen.
        </p>
      </div>

      {/* Anchored to the bottom and running off it: the oldest alerts
          fade into the blue and slip out of view, rather than every card
          going translucent. */}
      <div
        aria-hidden
        className="relative mt-auto -mb-6 flex w-full max-w-2xl flex-col gap-3 pt-12 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
      >
        <AnimatePresence initial={false} mode="popLayout">
          {stack.map(({ key, alert, age }) => (
            <motion.div
              key={key}
              layout={!reduceMotion}
              initial={{ opacity: 0, y: -24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
            >
              <AlertCard alert={alert} age={age} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
