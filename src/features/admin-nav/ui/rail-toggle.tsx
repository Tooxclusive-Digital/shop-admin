"use client";

import Image from "next/image";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

/**
 * The toggle at the top of the icon rail, on every page that narrows the
 * sidebar (the AI Assistant, Point of Sale, Temi): the logo mark, which
 * shows the panel icon on hover or focus and opens the full menu. It
 * only ever changes the sidebar (Tyler, 2026-11-17).
 */
export function RailToggle({
  label,
  hint,
  opens,
  onClick,
}: {
  /** What a click does, e.g. "Show full menu", "Hide chats". */
  label: string;
  /** One line under the label in the tooltip. */
  hint?: string;
  /** Opens a panel (the open icon), rather than closing one. */
  opens: boolean;
  onClick: () => void;
}) {
  const Icon = opens ? PanelLeftOpen : PanelLeftClose;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className="group relative flex size-9 items-center justify-center rounded-lg transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {/* Light mark in dark mode (CSS swap — no flash). logo.png is a
              white tile with a small bag in it; logo-light.png is the bag
              alone, edge to edge, so it's drawn at icon size (18px, like
              the rail's icons) rather than the tile's 28px. */}
          <Image
            src="/images/logo.png"
            alt=""
            width={28}
            height={28}
            priority
            className="transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0 dark:hidden"
          />
          <Image
            src="/images/logo-light.png"
            alt=""
            width={18}
            height={18}
            priority
            className="hidden size-[18px] transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0 dark:block"
          />
          <Icon className="absolute size-[18px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-56">
        <p className="font-medium">{label}</p>
        {hint && <p className="mt-0.5 opacity-80">{hint}</p>}
      </TooltipContent>
    </Tooltip>
  );
}
