// The customer's name as invoices and quotes print it: their display name,
// else their contact's name, else their email.
export function customerName(c: {
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}): string {
  return (
    c.displayName?.trim() ||
    [c.firstName, c.lastName].filter(Boolean).join(" ").trim() ||
    c.email?.trim() ||
    "—"
  );
}
