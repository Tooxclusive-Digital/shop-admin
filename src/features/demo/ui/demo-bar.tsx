import { Button } from "@/shared/ui/button";
import { IS_DEMO, SIGNUP_URL } from "../is-demo";
import { DemoToursButton } from "../tours/ui/demo-tours-dialog";

/**
 * Across the top of every page in the demo: whose store this is, that
 * nothing here is real or lasting, and the way to a store of your own.
 * In the same place as the support-access banner, and not dismissible:
 * someone who forgets they're in the demo shouldn't think their changes
 * are kept.
 */
export function DemoBar() {
  if (!IS_DEMO) return null;

  return (
    <div className="flex flex-col gap-2 bg-primary px-4 py-2.5 text-primary-foreground sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm">
        <span className="font-medium">
          You&apos;re exploring Ìtura, a demo store.
        </span>{" "}
        <span className="text-primary-foreground/80">
          Try anything you like. It all resets overnight.
        </span>
      </p>
      {/* The primary pair inverted: a clean button on the primary bar.
          Coloured through the variables rather than text-primary, which
          globals.css greys out on links in dark mode; there it takes the
          dark background colour so it reads on white. */}
      <div className="flex shrink-0 gap-2">
        <DemoToursButton />
        <Button
          asChild
          size="sm"
          className="shrink-0 bg-primary-foreground text-[var(--primary)] hover:bg-primary-foreground/90 dark:text-[var(--background)]"
        >
          <a href={SIGNUP_URL}>Start your free store</a>
        </Button>
      </div>
    </div>
  );
}
