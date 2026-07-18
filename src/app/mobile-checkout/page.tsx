import { Suspense } from "react";
import type { Viewport } from "next";
import { MobileCheckoutClient } from "./mobile-checkout-client";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function MobileCheckoutPage() {
  return (
    <Suspense fallback={null}>
      <MobileCheckoutClient />
    </Suspense>
  );
}
