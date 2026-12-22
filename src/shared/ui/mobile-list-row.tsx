import { cn } from "@/lib/utils";

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/** Short facts on one line: "3 items · Lekki shop". Empty ones drop out. */
export const facts = (
  ...parts: (string | number | false | null | undefined)[]
) => parts.filter((p) => p || p === 0).join(" · ");

/**
 * A table's row on a phone, the same shape in every list: what it is with a
 * quiet line or two under it on the left, the amount over its status on the
 * right. No labels ("Total", "Status"): each fact reads by itself, and the
 * rest is a tap away. Buttons in `actions` and `footer` don't open the row.
 */
export function MobileListRow({
  onClick,
  media,
  title,
  lines = [],
  amount,
  status,
  actions,
  footer,
  className,
}: {
  onClick?: () => void;
  /** A photo or avatar, 44px. */
  media?: React.ReactNode;
  title: React.ReactNode;
  lines?: React.ReactNode[];
  amount?: React.ReactNode;
  status?: React.ReactNode;
  /** The row's menu or its one button, at the far right. */
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "px-4 py-3",
        onClick && "cursor-pointer active:bg-muted/40",
        className,
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        {media && <div className="shrink-0">{media}</div>}

        <div className="min-w-0 flex-1 space-y-1">
          <div className="truncate text-[15px] font-medium">{title}</div>
          {lines.map((line, i) =>
            line ? (
              <div
                key={i}
                className="truncate text-[13px] text-muted-foreground tabular-nums"
              >
                {line}
              </div>
            ) : null,
          )}
        </div>

        {(amount || status) && (
          <div className="flex max-w-[55%] shrink-0 flex-col items-end gap-1.5">
            {amount && (
              <div className="text-[15px] font-semibold tabular-nums">
                {amount}
              </div>
            )}
            {status}
          </div>
        )}

        {actions && (
          <div
            className="-mt-1 -mr-2 flex shrink-0 items-center gap-1"
            onClick={stop}
            onPointerDown={stop}
            onKeyDown={stop}
          >
            {actions}
          </div>
        )}
      </div>

      {footer && (
        <div
          className="mt-2.5"
          onClick={stop}
          onPointerDown={stop}
          onKeyDown={stop}
        >
          {footer}
        </div>
      )}
    </div>
  );
}
