"use client";

import * as React from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/shared/ui/button";
import { cn } from "@/lib/utils";

type Props = Omit<ButtonProps, "children" | "asChild"> & {
  /** Something from the menu is running: a spinner beside the label. */
  busy?: boolean;
};

/**
 * The trigger for a page's or a toolbar's menu of more actions, as words
 * rather than a ⋯ icon. Table rows, cards and list rows keep their ⋯
 * icon. Pass it as a DropdownMenuTrigger's asChild child.
 */
export const MoreActionsButton = React.forwardRef<HTMLButtonElement, Props>(
  function MoreActionsButton(
    { busy, className, variant, size, ...props },
    ref,
  ) {
    return (
      <Button
        ref={ref}
        type="button"
        variant={variant ?? "outline"}
        size={size ?? "sm"}
        className={cn("gap-1 whitespace-nowrap", className)}
        {...props}
      >
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
        More actions
        <ChevronDown className="size-3.5 opacity-70" />
      </Button>
    );
  },
);
