"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

/**
 * Redeems a handoff code and signs in as the merchant.
 *
 * The redemption itself goes through this app's own API route, not the
 * backend directly: the backend's response carries a live impersonation
 * token, and routing it through the server keeps it out of the browser's
 * network tab. What comes back here is only what next-auth needs.
 */
export function SupportAccessEnter({ code }: { code: string }) {
  const router = useRouter();
  const [error, setError] = React.useState<string | null>(null);
  const ran = React.useRef(false);

  React.useEffect(() => {
    // A code is single-use; React's dev-mode double-invoke would spend it
    // on the first pass and fail on the second.
    if (ran.current) return;
    ran.current = true;

    (async () => {
      try {
        const res = await fetch("/api/support-access/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          setError(body?.message ?? "This link is no longer valid.");
          return;
        }

        const { user, backendTokens, permissions } = await res.json();

        const signInRes = await signIn("credentials", {
          redirect: false,
          user: JSON.stringify(user),
          backendTokens: JSON.stringify(backendTokens),
          permissions: JSON.stringify(permissions ?? []),
        });

        if (signInRes?.error) {
          setError(signInRes.error);
          return;
        }

        // /dashboard, not "/": that is the login page (it is in
        // PUBLIC_ROUTES), so landing there after a successful sign-in
        // looks exactly like the sign-in having failed.
        router.replace("/dashboard");
      } catch {
        setError("Couldn't start the session.");
      }
    })();
  }, [code, router]);

  // No outer full-screen wrapper: AuthShell already centres this in its
  // own layout, and a second min-h-screen container nests one inside the
  // other.
  return (
    <div className="text-center">
      {error ? (
        <>
          <h1 className="text-lg font-semibold">Can&apos;t start session</h1>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Starting session…</p>
      )}
    </div>
  );
}
