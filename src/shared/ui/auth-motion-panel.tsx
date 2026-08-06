"use client";

import { motion } from "framer-motion";
import {
  PiShoppingCart,
  PiCreditCard,
  PiWhatsappLogo,
  PiChartLineUp,
  PiPackage,
  PiStorefront,
} from "react-icons/pi";

// One card per core thing the product does — cycles through automatically
// since this panel has no scroll of its own to trigger on (auth is a fixed
// split layout, not a long page). Each card slides/fades in, holds, then
// hands off to the next; the icon chips orbit continuously in the
// background and stagger in on mount rather than appearing all at once.
const FEATURES = [
  {
    icon: PiStorefront,
    title: "Launch your storefront",
    description: "A branded online store, live in minutes.",
  },
  {
    icon: PiShoppingCart,
    title: "Sell everywhere",
    description: "Orders from your storefront, WhatsApp, and more — one dashboard.",
  },
  {
    icon: PiCreditCard,
    title: "Get paid your way",
    description: "Card, bank transfer, and WhatsApp checkout, built in.",
  },
  {
    icon: PiPackage,
    title: "Track every order",
    description: "Inventory, fulfillment, and stock levels in real time.",
  },
  {
    icon: PiChartLineUp,
    title: "See what's working",
    description: "Sales analytics that actually tell you what to do next.",
  },
  {
    icon: PiWhatsappLogo,
    title: "Talk to customers",
    description: "WhatsApp orders and support, without leaving the app.",
  },
];

const ORBIT_ICONS = FEATURES.map((f) => f.icon);

function OrbitIcon({
  Icon,
  index,
  total,
}: {
  Icon: (typeof ORBIT_ICONS)[number];
  index: number;
  total: number;
}) {
  // Elliptical, not circular — the card is wider than it is tall, so a
  // uniform radius clips its corners. Push icons out further to clear it.
  const angle = (index / total) * Math.PI * 2;
  const radiusX = 230;
  const radiusY = 190;
  const x = Math.cos(angle) * radiusX;
  const y = Math.sin(angle) * radiusY;

  return (
    <motion.div
      className="absolute left-1/2 top-1/2 flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm"
      style={{ marginLeft: -22, marginTop: -22 }}
      initial={{ x, y, opacity: 0, scale: 0.5 }}
      animate={{
        x: [x, x * 1.06, x],
        y: [y, y * 1.06, y],
        opacity: 1,
        scale: 1,
      }}
      transition={{
        opacity: { duration: 0.5, delay: index * 0.08 },
        scale: {
          type: "spring",
          stiffness: 260,
          damping: 18,
          delay: index * 0.08,
        },
        x: {
          duration: 6 + index,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.5 + index * 0.08,
        },
        y: {
          duration: 6 + index,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.5 + index * 0.08,
        },
      }}
    >
      <Icon className="h-5 w-5 text-primary/70" />
    </motion.div>
  );
}

export function AuthMotionPanel() {
  return (
    <div className="relative flex h-[480px] w-full max-w-2xl items-center justify-center">
      {/* Ambient orbiting icons */}
      <div className="absolute inset-0">
        {ORBIT_ICONS.map((Icon, i) => (
          <OrbitIcon key={i} Icon={Icon} index={i} total={ORBIT_ICONS.length} />
        ))}
      </div>

      {/* Rotating feature cards, center stage */}
      <div className="relative h-56 w-72">
        {FEATURES.map((feature, i) => {
          const Icon = feature.icon;
          const delay = i * 3;
          return (
            <motion.div
              key={feature.title}
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-3xl bg-white p-6 text-center shadow-lg"
              initial={{ opacity: 0, y: 16 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: [16, 0, 0, -16],
              }}
              transition={{
                duration: 3,
                times: [0, 0.15, 0.85, 1],
                repeat: Infinity,
                repeatDelay: (FEATURES.length - 1) * 3,
                delay,
                ease: "easeInOut",
              }}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <Icon className="h-7 w-7 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-foreground">{feature.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
