import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Check, Loader2 } from "lucide-react";

const buttonVariants = cva(
  "inline-flex items-center cursor-pointer justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 font-semibold",
        outline:
          "border border-input bg-background shadow-xs hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80 border border-border",
        ghost: "bg-transparent hover:bg-muted hover:text-accent-foreground",
        link: "text-primary text-sm underline-offset-4 hover:underline font-semibold",
        clean: "bg-transparent border border-border hover:bg-muted",
        black: "bg-black text-white shadow-sm hover:bg-gray-800 font-semibold",
      },
      size: {
        default: "h-[46px] px-6 py-2",
        sm: "h-9 rounded-md px-3 text-sm",
        lg: "h-[38px] rounded-md px-8",
        icon: "h-[34px] w-[34px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "sm",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
  /**
   * What the button says once it has worked ("Sent"), in place of a toast.
   * Show it with `isDone`, from useDone().
   */
  doneLabel?: string;
  /** What it says while it works ("Sending"). Goes with `doneLabel`. */
  busyLabel?: string;
  isDone?: boolean;
}

/**
 * A button's labels in one place, one showing at a time: the button is as
 * wide as the longest, so nothing beside it moves.
 */
function ResultLabels({
  labels,
  showing,
}: {
  labels: React.ReactNode[];
  showing: number;
}) {
  return (
    <span className="grid items-center">
      {labels.map((label, i) => (
        <span
          key={i}
          aria-hidden={i !== showing}
          className={cn(
            "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition duration-200 ease-out motion-reduce:transition-none",
            i < showing && "-translate-y-2.5 opacity-0",
            i > showing && "translate-y-2.5 opacity-0",
          )}
        >
          {label}
        </span>
      ))}
    </span>
  );
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      doneLabel,
      busyLabel,
      isDone = false,
      children,
      ...props
    },
    ref,
  ) => {
    if (doneLabel && !asChild) {
      const working = isLoading && !isDone;
      const solid = !variant || variant === "default";
      // A red button stays red: green right after a delete reads wrong.
      const staysRed = variant === "destructive";
      return (
        <>
          <button
            ref={ref}
            {...props}
            disabled={isLoading || isDone || props.disabled}
            className={cn(
              buttonVariants({ variant, size }),
              "overflow-hidden duration-200",
              (working || isDone) && "disabled:opacity-100",
              isDone &&
                !staysRed &&
                (solid
                  ? "bg-[var(--toast-success)] text-[var(--toast-foreground)]"
                  : "text-emerald-700 dark:text-emerald-400"),
              className,
            )}
          >
            <ResultLabels
              showing={isDone ? 2 : working ? 1 : 0}
              labels={[
                children,
                <>
                  <Loader2 className="animate-spin" />
                  {busyLabel ?? children}
                </>,
                <>
                  <Check strokeWidth={3} />
                  {doneLabel}
                </>,
              ]}
            />
          </button>
          <span role="status" className="sr-only">
            {isDone ? doneLabel : ""}
          </span>
        </>
      );
    }

    const Comp = asChild ? Slot : "button";

    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size, className }),
          isLoading && "cursor-not-allowed opacity-75",
        )}
        ref={ref}
        disabled={isLoading || props.disabled}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {isLoading && <Loader2 className="animate-spin h-5 w-5" />}
            {children}
          </>
        )}
      </Comp>
    );
  },
);

Button.displayName = "Button";

export { Button, buttonVariants };
