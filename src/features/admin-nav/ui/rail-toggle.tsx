"use client";

import Image from "next/image";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

/**
 * The one toggle at the top of the icon rail, shared by every page that
 * narrows the sidebar (the AI Assistant, Point of Sale): the logo mark,
 * which shows the panel icon on hover or focus and opens or closes the
 * panel beside it (the AI Assistant's chats, Point of Sale's full menu).
 * Same look and behaviour on both, so there's one "close" to learn
 * (Tyler, 2026-11-17).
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
          className="group relative flex size-10 items-center justify-center rounded-lg transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {/* Light mark in dark mode (CSS swap — no flash). logo.png is a
              white tile with a small bag in it; logo-light.png is the bag
              alone, edge to edge, so it's drawn at icon size (20px, like
              the rail's icons) rather than the tile's 32px. */}
          <Image
            src="/images/logo.png"
            alt=""
            width={32}
            height={32}
            priority
            className="transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0 dark:hidden"
          />
          <Image
            src="/images/logo-light.png"
            alt=""
            width={20}
            height={20}
            priority
            className="hidden size-5 transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0 dark:block"
          />
          <Icon className="absolute size-5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-56">
        <p className="font-medium">{label}</p>
        {hint && <p className="mt-0.5 opacity-80">{hint}</p>}
      </TooltipContent>
    </Tooltip>
  );
}
