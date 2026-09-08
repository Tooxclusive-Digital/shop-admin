"use client";

import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

// A link now the form is a page: no open state to own, and the target is
// something a merchant can middle-click or bookmark like any other route.
export function NewStaffMemberButton() {
  const { activeStoreId } = useStoreScope();

  if (!activeStoreId) return null;

  return (
    <Button asChild>
      <Link href="/bookings/services/staff/new">New staff member</Link>
    </Button>
  );
}
