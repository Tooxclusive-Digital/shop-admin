"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/shared/ui/button";
import { SIGNUP_URL } from "../is-demo";

type State = "entering" | "rebuilding" | "failed";

/**
 * The demo's front door, in place of the login form: signs the visitor
 * into Ìtura with no sign-up (POST /api/demo/enter, then the same
 * next-auth sign-in as a password login).
 *
 * It's also how a visitor gets back in after the nightly rebuild: their
 * old login no longer exists, so the refresh fails, they're signed out to
 * "/", and this signs them in again.
 */
export function DemoEnter() {
  const router = useRouter();
  const [state, setState] = useState<State>("entering");
  const started = useRef(false);

  const enter = useCallback(async () => {
    setState("entering");
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/demo/enter`,
        { method: "POST" },
      );
      // 503: the store is being rebuilt (or hasn't been built yet).
      if (res.status === 503) {
        setState("rebuilding");
        return;
      }
      if (!res.ok) throw new Error(`demo enter: ${res.status}`);

      const body = await res.json();
      const data = body?.data ?? body;
      const result = await signIn("credentials", {
        redirect: false,
        user: JSON.stringify(data.user),
        backendTokens: JSON.stringify(data.backendTokens),
        permissions: JSON.stringify(data.permissions ?? []),
      });
      if (!result || result.error) throw new Error("demo sign-in failed");

      // A tour link (?tour=whatsapp&play=1 or &guided=1, docs/demo/tours.md)
      // keeps its tour through the sign-in.
      const from = new URLSearchParams(window.location.search);
      const keep = new URLSearchParams();
      for (const key of ["tour", "play", "guided"]) {
        const value = from.get(key);
        if (value) keep.set(key, value);
      }
      const query = keep.toString();
      router.replace(query ? `/dashboard?${query}` : "/dashboard");
    } catch {
      setState("failed");
    }
  }, [router]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void enter();
  }, [enter]);

  if (state === "entering") {
    return (
      <div className="text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Opening Ìtura
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          A made-up Lagos store, set up and trading. Look around and change
          anything you like.
        </p>
      </div>
    );
  }

  return (
    <div className="text-center">
      <h1 className="text-xl font-semibold text-foreground">
        {state === "rebuilding"
          ? "Ìtura is being refreshed"
          : "We couldn't open the demo"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {state === "rebuilding"
          ? "The demo store is rebuilt every night. It takes a minute or two."
          : "Check your connection and try again."}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Button type="button" onClick={() => void enter()}>
          Try again
        </Button>
        <Button asChild variant="outline">
          <a href={SIGNUP_URL}>Start your free store</a>
        </Button>
      </div>
    </div>
  );
}
