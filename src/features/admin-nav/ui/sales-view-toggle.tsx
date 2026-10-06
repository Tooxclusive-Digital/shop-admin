"use client";

import Image from "next/image";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useSalesView } from "../hooks/use-sales-view";

/**
 * Sales view's switch, in the sidebar's logo row, working like the
 * collapse button of a sidebar that minimises to icons: on the full
 * sidebar it sits right of the logo, and on the icon rail sales view
 * leaves behind, the logo itself becomes the way back (it shows the
 * expand icon on hover). A tooltip says what the mode is either way.
 *
 * It used to be a labelled button in the top bar, where it read as one
 * more action stacked over every page's own (Import and Add customer sat
 * right under it).
 */
export function SalesViewToggle({ collapsed }: { collapsed?: boolean }) {
  const { toggleSalesView } = useSalesView();

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={toggleSalesView}
            aria-label="Exit sales view"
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
            <PanelLeftOpen className="absolute size-5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-56">
          <p className="font-medium">Exit sales view</p>
          <p className="mt-0.5 opacity-80">Bring back the full menu.</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={toggleSalesView}
          aria-label="Sales view"
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <PanelLeftClose className="size-[18px]" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-60">
        <p className="font-medium">Sales view</p>
        <p className="mt-0.5 opacity-80">
          Shrinks the menu to the screens you need to serve a customer at the
          counter.
        </p>
      </TooltipContent>
    </Tooltip>
  );
}
