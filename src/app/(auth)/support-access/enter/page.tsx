import { redirect } from "next/navigation";
import { SupportAccessEnter } from "@/features/support-access/ui/support-access-enter";

/**
 * Where a support operator lands when starting a session.
 *
 * The code in the URL is single-use and lives 60 seconds; the real token
 * never travels this way. The exchange happens server-side in the route
 * handler below, so even this page never sees a live credential until
 * next-auth has already turned it into a session cookie.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;

  if (!code) redirect("/");

  return <SupportAccessEnter code={code} />;
}
