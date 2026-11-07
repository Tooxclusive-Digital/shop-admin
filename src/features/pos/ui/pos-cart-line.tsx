"use client";

import { PiMinus, PiPencilSimple, PiPlus, PiTrash } from "react-icons/pi";

type Props = {
  name: string;
  /** Marks an off-catalog line. */
  custom?: boolean;
  /** The unit price as shown under the name. */
  unitPrice: string;
  quantity: number;
  total: string;
  onDecrease: () => void;
  onIncrease: () => void;
  /** Catalog lines only: a custom item's price is set when it's added. */
  onEditPrice?: () => void;
  onRemove: () => void;
};

const STEP_BUTTON =
  "flex h-6 w-6 items-center justify-center rounded-md border bg-muted hover:bg-accent";

/**
 * One line in the till's cart, laid out like the POS app's: the name on
 * its own line, then unit price, quantity, line total and actions.
 */
export function PosCartLine({
  name,
  custom,
  unitPrice,
  quantity,
  total,
  onDecrease,
  onIncrease,
  onEditPrice,
  onRemove,
}: Props) {
  return (
    <div className="border-b border-border/60 px-3 py-2">
      <p className="truncate text-sm font-semibold">
        {name}
        {custom && (
          <span className="text-xs font-normal text-primary"> (custom)</span>
        )}
      </p>
      <div className="mt-1 flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {unitPrice}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDecrease}
            aria-label={`Decrease quantity of ${name}`}
            className={STEP_BUTTON}
          >
            <PiMinus size={12} />
          </button>
          <span className="min-w-5 text-center text-sm font-semibold tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            onClick={onIncrease}
            aria-label={`Increase quantity of ${name}`}
            className={STEP_BUTTON}
          >
            <PiPlus size={12} />
          </button>
        </div>
        <span className="min-w-24 shrink-0 text-right text-sm font-bold tabular-nums">
          {total}
        </span>
        <div className="flex items-center gap-2 text-muted-foreground">
          {onEditPrice ? (
            <button
              type="button"
              onClick={onEditPrice}
              aria-label={`Edit price of ${name}`}
              className="hover:text-primary"
            >
              <PiPencilSimple size={15} />
            </button>
          ) : (
            // Keeps the quantity and total in line with the other rows.
            <span className="w-[15px]" aria-hidden />
          )}
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${name}`}
            className="hover:text-destructive"
          >
            <PiTrash size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
