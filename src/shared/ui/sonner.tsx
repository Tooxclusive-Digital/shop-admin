"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * Status toasts in solid colours, from the --toast-* tokens in
 * globals.css, which carry a light and a dark set.
 *
 * Set through sonner's own colour variables rather than Tailwind classes:
 * sonner injects its stylesheet unlayered, so its rich-colour rules beat
 * any utility class and the bg-* classes that used to sit here never
 * applied. An inline variable on the toaster outranks sonner's per-theme
 * defaults, and pointing it at a token lets the theme switch the colour
 * with no JavaScript. Plain and loading toasts keep sonner's own light and
 * dark styling.
 */
const statusColours = Object.fromEntries(
  (["success", "error", "warning", "info"] as const).flatMap((status) => [
    [`--${status}-bg`, `var(--toast-${status})`],
    [`--${status}-border`, `var(--toast-${status}-border)`],
    [`--${status}-text`, "var(--toast-foreground)"],
  ]),
);

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      richColors // what applies the --success-bg etc. colours below
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "rounded-lg border shadow-md px-4 py-3 text-sm flex items-start gap-3",
        },
      }}
      style={
        {
          "--border-radius": "var(--radius)",
          ...statusColours,
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
