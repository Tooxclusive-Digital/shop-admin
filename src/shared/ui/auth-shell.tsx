import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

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

      {/* Right side: image panel */}
      <div className="hidden lg:flex flex-1 items-center justify-center bg-gray-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019f5589-375b-735e-bdf6-c8044b848510/stores/019f558b-5330-703c-a96f-3c8665d78432/media/files/tmp/019f5d79-c1a2-7794-9b1a-b6290011972c-auth-image.png"
          alt="Auth background"
          className="w-3/4 max-w-md object-contain"
        />
      </div>
    </div>
  );
}
