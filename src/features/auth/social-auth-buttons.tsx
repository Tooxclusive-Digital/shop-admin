"use client";

import { GoogleAuthButton } from "@/features/auth/google/google-auth-button";
import { AppleAuthButton } from "@/features/auth/apple/apple-auth-button";

// Inlined at build time, so these are constants per deploy.
const GOOGLE_ON = !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const APPLE_ON =
  !!process.env.NEXT_PUBLIC_APPLE_SERVICES_ID &&
  !!process.env.NEXT_PUBLIC_APPLE_REDIRECT_URI;

/**
 * Google and Apple side by side, each half the form's width, stacking on
 * a narrow phone. Whichever is set up alone takes the full width.
 */
export function SocialAuthButtons({
  context,
  apple = true,
}: {
  context: "signin" | "signup";
  /** False while connecting Apple to an existing login. */
  apple?: boolean;
}) {
  const showApple = APPLE_ON && apple;
  if (!GOOGLE_ON && !showApple) return null;

  return (
    <div
      className={
        GOOGLE_ON && showApple ? "grid grid-cols-1 gap-3 sm:grid-cols-2" : ""
      }
    >
      {GOOGLE_ON && (
        /* Google's script renders a fixed-size tree its own width option
           caps at 400px, so .google-btn-fill stretches it to fill the
           cell (see globals.css). */
        <div className="google-btn-fill h-12 w-full overflow-hidden">
          <GoogleAuthButton context={context} />
        </div>
      )}
      {showApple && <AppleAuthButton context={context} />}
    </div>
  );
}
