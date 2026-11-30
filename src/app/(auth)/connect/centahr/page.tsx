import type { Metadata } from "next";
import { ConnectCentahr } from "@/features/settings/integrations/centahr/ui/connect-centahr";

export const metadata: Metadata = { title: "Connect CentaHR · SalesCenta" };

/**
 * CentaHR opens this, usually in a popup, with its client ID, the address
 * to send the answer back to, and its own state. The page checks the
 * sign-in itself (it's a public route in proxy.ts), so it can bring
 * someone back here after they sign in.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    client_id?: string;
    redirect_uri?: string;
    state?: string;
  }>;
}) {
  const q = await searchParams;
  return (
    <ConnectCentahr
      clientId={q.client_id ?? ""}
      redirectUri={q.redirect_uri ?? ""}
      state={q.state ?? ""}
    />
  );
}
