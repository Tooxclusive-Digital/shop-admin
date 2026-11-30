/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { takeReturnPath } from "@/features/auth/return-path";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";

declare global {
  interface Window {
    AppleID?: any;
  }
}

const APPLE_JS_SRC =
  "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";

/** Apple's logo glyph, drawn in the text colour (Apple's button guidelines). */
function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

function loadAppleJs(): Promise<void> {
  if (window.AppleID?.auth) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(
      `script[src="${APPLE_JS_SRC}"]`,
    ) as HTMLScriptElement | null;
    const script = existing ?? document.createElement("script");
    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () => reject(new Error("load failed")));
    if (!existing) {
      script.src = APPLE_JS_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

/**
 * Sign in with Apple, in Apple's popup (no page redirect). Apple hands back
 * an ID token and a one-time code, plus the person's name the first time
 * they authorise SalesCenta; the backend checks the token with Apple
 * (/api/apple-login → POST /auth/apple).
 *
 * Sits under the Google button, the same height and outline style. Hidden
 * until NEXT_PUBLIC_APPLE_SERVICES_ID is set, like Google's.
 */
export function AppleAuthButton({
  context = "signin",
}: {
  context?: "signin" | "signup";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const ready = useRef<Promise<void> | null>(null);

  const clientId = process.env.NEXT_PUBLIC_APPLE_SERVICES_ID;
  const redirectURI = process.env.NEXT_PUBLIC_APPLE_REDIRECT_URI;

  // Load Apple's script ahead of the click, so the popup opens straight
  // from the click (browsers block popups opened after a delay).
  useEffect(() => {
    if (!clientId || !redirectURI) return;
    ready.current = loadAppleJs().catch(() => undefined);
  }, [clientId, redirectURI]);

  if (!clientId || !redirectURI) return null;

  const onClick = async () => {
    setBusy(true);
    try {
      await ready.current;
      if (!window.AppleID?.auth) throw new Error("not loaded");

      // Checked on return, so a response we didn't ask for is ignored.
      const state = crypto.randomUUID();
      window.AppleID.auth.init({
        clientId,
        scope: "name email",
        redirectURI,
        state,
        usePopup: true,
      });

      let response: any;
      try {
        response = await window.AppleID.auth.signIn();
      } catch (err: any) {
        // Closing the popup isn't an error worth a toast.
        if (err?.error === "popup_closed_by_user") return;
        if (err?.error === "user_cancelled_authorize") return;
        throw err;
      }

      const auth = response?.authorization;
      if (!auth?.id_token || auth.state !== state) {
        throw new Error("bad response");
      }

      const res = await fetch("/api/apple-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken: auth.id_token,
          code: auth.code,
          firstName: response?.user?.name?.firstName,
          lastName: response?.user?.name?.lastName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error ?? "Apple sign-in failed");
        return;
      }

      // No SalesCenta account for this Apple ID yet: finish on the
      // signup form, which also offers connecting an existing login.
      if (data.status === "needs_registration") {
        const q = new URLSearchParams({
          aticket: data.ticket,
          aemail: data.profile?.email ?? "",
          afirst: data.profile?.firstName ?? "",
          alast: data.profile?.lastName ?? "",
        });
        if (data.profile?.isPrivateEmail) q.set("aprivate", "1");
        router.push(`/signup?${q.toString()}`);
        return;
      }

      const signInResult = await signIn("credentials", {
        redirect: false,
        user: JSON.stringify(data.user),
        backendTokens: JSON.stringify(data.backendTokens),
        permissions: JSON.stringify(data.permissions),
      });
      if (signInResult?.error) {
        toast.error("Sign-in failed — please try again");
        return;
      }

      router.push(
        !data.onboardingCompleted && data.user.role === "owner"
          ? "/setup"
          : (takeReturnPath() ?? "/dashboard"),
      );
    } catch {
      toast.error("Apple sign-in failed — please try again");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      // Matches Google's outline button beside it: no shadow, regular weight.
      className="h-12 w-full text-base font-normal shadow-none"
      isLoading={busy}
      onClick={onClick}
    >
      <AppleLogo />
      {context === "signup" ? "Sign up with Apple" : "Sign in with Apple"}
    </Button>
  );
}
