/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";

declare global {
  interface Window {
    google?: any;
  }
}

const GSI_SRC = "https://accounts.google.com/gsi/client";

/**
 * Official Google Identity Services button. Returns an ID token directly
 * in the browser (origin-authorized — no redirect URI dance), which we
 * verify server-side via /api/auth/google.
 */
export function GoogleAuthButton({
  context = "signin",
}: {
  context?: "signin" | "signup";
}) {
  const router = useRouter();
  const slot = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || !slot.current) return;

    const onCredential = async (response: { credential: string }) => {
      try {
        const res = await fetch("/api/google-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken: response.credential }),
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data?.error ?? "Google sign-in failed");
          return;
        }

        // Unknown email → finish account creation on the signup form
        if (data.status === "needs_registration") {
          const q = new URLSearchParams({
            gticket: data.ticket,
            gemail: data.profile?.email ?? "",
            gfirst: data.profile?.firstName ?? "",
            glast: data.profile?.lastName ?? "",
          });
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
          setError("Sign-in failed — please try again");
          return;
        }

        if (!data.onboardingCompleted && data.user.role === "owner") {
          router.push("/setup");
        } else {
          router.push("/dashboard");
        }
      } catch {
        setError("Google sign-in failed — please try again");
      }
    };

    const init = () => {
      if (!window.google?.accounts?.id || !slot.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: onCredential,
      });
      window.google.accounts.id.renderButton(slot.current, {
        theme: "outline",
        size: "large",
        width: slot.current.offsetWidth || 320,
        text: context === "signup" ? "signup_with" : "signin_with",
        logo_alignment: "center",
      });
    };

    if (window.google?.accounts?.id) {
      init();
      return;
    }

    const existing = document.querySelector(
      `script[src="${GSI_SRC}"]`,
    ) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", init);
      return () => existing.removeEventListener("load", init);
    }

    const script = document.createElement("script");
    script.src = GSI_SRC;
    script.async = true;
    script.onload = init;
    document.head.appendChild(script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context, router]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  if (!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-gray-200" />
        <span className="select-none text-sm text-gray-600">or</span>
        <span className="h-px flex-1 bg-gray-200" />
      </div>
      <div ref={slot} className="flex w-full justify-center" />
    </div>
  );
}
