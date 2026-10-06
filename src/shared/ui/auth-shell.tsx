import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AuthMotionPanel } from "./auth-motion-panel";

const SITE_URL = "https://www.salescenta.com";

export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    // h-screen with overflow-hidden, not min-h-screen: the page itself
    // must not grow, otherwise a long form (signup has nine fields)
    // scrolls the whole document and takes the feature panel with it.
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Left side: content — the only scrollable region. The bar itself
          is hidden: it would sit hard against the feature panel and read
          as a divider between the two halves. */}
      <div className="no-scrollbar flex flex-1 flex-col items-center overflow-y-auto px-8 pt-8">
        {/* The single owner of auth page width — the forms inside set
            none of their own, so they all line up and the logo above is
            never wider than the form beneath it.
            my-auto centres a short form while still letting a tall one
            start from the top and scroll, which justify-center would
            not — it would clip the overflow above the viewport. */}
        <div className="my-auto w-full max-w-xl py-8">
          <Link href="/" className="mb-8 flex justify-center">
            <Image
              src="/images/salescenta-logo.png"
              alt="SalesCenta"
              width={174}
              height={33}
              priority
              className="dark:hidden"
            />
            <Image
              src="/images/salescenta-logo-light.png"
              alt="SalesCenta"
              width={174}
              height={33}
              priority
              className="hidden dark:block"
            />
          </Link>
          {children}
        </div>

        <footer className="flex w-full max-w-xl items-center justify-between gap-4 py-6 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} SalesCenta</span>
          <nav className="flex items-center gap-4">
            <a
              href={`${SITE_URL}/terms`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground"
            >
              Terms
            </a>
            <a
              href={`${SITE_URL}/privacy`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground"
            >
              Privacy
            </a>
          </nav>
        </footer>
      </div>

      {/* Right side: the brand panel — full height, edge to edge, so the
          screen reads as two halves. Fixed, never scrolls. */}
      <div className="hidden h-full flex-1 lg:flex">
        <AuthMotionPanel />
      </div>
    </div>
  );
}
