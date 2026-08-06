import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AuthMotionPanel } from "./auth-motion-panel";

export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      {/* Left side: content */}
      <div className="flex flex-1 flex-col items-center justify-center bg-white p-8">
        <div className="w-full max-w-xl">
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

      {/* Right side: animated feature panel */}
      <div className="hidden lg:flex flex-1 items-center justify-center bg-gray-100">
        <AuthMotionPanel />
      </div>
    </div>
  );
}
