"use client";

import { PanelLeftClose } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useSalesView } from "../hooks/use-sales-view";
import { RailToggle } from "./rail-toggle";

/**
 * Sales view's switch, in the sidebar's logo row, working like the
 * collapse button of a sidebar that minimises to icons: on the full
 * sidebar it sits right of the logo, and on the icon rail sales view
 * leaves behind, the logo itself becomes the way back (RailToggle, the
 * same control the AI Assistant's rail uses). A tooltip says what the
 * mode is either way.
 *
 * It used to be a labelled button in the top bar, where it read as one
 * more action stacked over every page's own (Import and Add customer sat
 * right under it).
 */
export function SalesViewToggle({ collapsed }: { collapsed?: boolean }) {
  const { toggleSalesView } = useSalesView();

  if (collapsed) {
    return (
      <RailToggle
        label="Exit sales view"
        hint="Bring back the full menu."
        opens
        onClick={toggleSalesView}
      />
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
