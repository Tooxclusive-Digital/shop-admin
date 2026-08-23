"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

// A merchant landing on /billing or /billing/plans while locked out (no
// usable subscription) has no sidebar/topnav to fall back on — this is
// the one way out besides subscribing, so they aren't stuck.
export function BillingShellHeader() {
  return (
    <div className="mb-4 flex justify-end">
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <LogOut className="h-4 w-4" />
        Log out
      </button>
    </div>
  );
}
