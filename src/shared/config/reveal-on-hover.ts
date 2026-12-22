/**
 * A button inside a `group` that stays out of the way until the pointer is
 * over the row or card. Tablets and phones have no hover, so on anything
 * with a touch screen it always shows: never hide a control on hover alone.
 */
export const REVEAL_ON_HOVER =
  "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 any-pointer-coarse:opacity-100";
