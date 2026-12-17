import { cn } from "@/lib/utils";
import { paymentMethodTone } from "../config/payment-method-tone";

/**
 * A payment method's mark beside its name, in the method's colour
 * (payment-method-tone.ts): the same everywhere payments are listed.
 */
export function PaymentMethodIcon({
  method,
  className,
}: {
  method?: string | null;
  className?: string;
}) {
  const { Icon, className: tone } = paymentMethodTone(method);
  return (
    <Icon aria-hidden className={cn("size-4 shrink-0", tone, className)} />
  );
}
