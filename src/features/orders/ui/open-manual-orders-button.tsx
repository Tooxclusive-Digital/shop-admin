"use client";

import Link from "next/link";
import { Button } from "@/shared/ui/button";

/** Opens the New order page, where items are added before saving. */
export function CreateManualOrderButton() {
  return (
    <Button className="btn" asChild>
      <Link href="/sales/orders/new">Create Manual Order</Link>
    </Button>
  );
}
