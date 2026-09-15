import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AuthMotionPanel } from "./auth-motion-panel";

export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    // h-screen with overflow-hidden, not min-h-screen: the page itself
    // must not grow, otherwise a long form (signup has nine fields)
    // scrolls the whole document and takes the feature panel with it.
    <div className="flex h-screen overflow-hidden">
      {/* Left side: content — the only scrollable region. The bar itself
          is hidden: it would sit hard against the feature panel and read
          as a divider between the two halves. */}
      <div className="no-scrollbar flex flex-1 flex-col items-center overflow-y-auto bg-white p-8">
        {/* The single owner of auth page width — the forms inside set
            none of their own, so they all line up and the logo above is
            never wider than the form beneath it.
            my-auto centres a short form while still letting a tall one
            start from the top and scroll, which justify-center would
            not — it would clip the overflow above the viewport. */}
        <div className="my-auto w-full max-w-xl">
          <Link href="/" className="mb-8 flex justify-center">
            <Image
              src="/images/salescenta-logo.png"
              alt="SalesCenta"
              width={174}
              height={33}
              priority
            />
          </Link>
          {children}
        </div>
      </div>

      {/* Right side: animated feature panel — fixed, never scrolls. */}
      <div className="hidden h-full flex-1 items-center justify-center overflow-hidden bg-gray-100 lg:flex">
        <AuthMotionPanel />
      </div>
    </div>
  );
}
