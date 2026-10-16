import { toast } from "sonner";

/**
 * Ticking off a won deal's follow-up (a restock check, a testimonial) is
 * the moment to sell again: the toast offers a new deal for the customer,
 * which opens the quick-add on the board with them picked.
 */
export function afterSaleDone(
  customer: { id: string; name: string },
  go: (href: string) => void,
) {
  toast.success("Done.", {
    action: {
      label: `New deal for ${customer.name}`,
      onClick: () => go(`/sales/pipeline?add=1&customer=${customer.id}`),
    },
  });
}
