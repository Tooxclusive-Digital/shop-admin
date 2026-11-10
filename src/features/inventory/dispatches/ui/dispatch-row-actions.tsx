"use client";

import { Loader2, MoreVertical, PackageCheck } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { DispatchListItem } from "../hooks/use-dispatches";
import { ConfirmDispatchControl } from "./confirm-dispatch-control";

export function DispatchRowActions({
  dispatch,
}: {
  dispatch: DispatchListItem;
}) {
  // The row opens the dispatch page on click; nothing in here, the
  // confirm sheet included (portals bubble through React), should.
  return (
    <div onClick={(e) => e.stopPropagation()}>
      <ConfirmDispatchControl dispatch={dispatch}>
        {(open, pending) => (
          <div className="flex items-center justify-end pr-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Dispatch actions"
                  className="size-8 text-muted-foreground hover:text-foreground"
                >
                  {pending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <MoreVertical className="size-4" />
                  )}
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem disabled={pending} onSelect={open}>
                  <PackageCheck className="size-4" />
                  Confirm dispatch
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </ConfirmDispatchControl>
    </div>
  );
}
