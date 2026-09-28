import type { ShippingOption } from "../hooks/use-shipping-options";

/** "Lagos, Ogun +2 more", or "All regions" for a catch-all option. */
export function shippingCoverageLabel(
  opt: Pick<ShippingOption, "states">,
  max = 4,
): string {
  if (opt.states.length === 0) return "All regions";
  if (opt.states.length <= max) return opt.states.join(", ");
  return `${opt.states.slice(0, max).join(", ")} +${opt.states.length - max} more`;
}
