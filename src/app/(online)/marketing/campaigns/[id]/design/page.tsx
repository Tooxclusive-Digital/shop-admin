import { redirect } from "next/navigation";
import { getServerAuthSession } from "@/lib/auth/auth-options";
import { SessionWatch } from "@/lib/auth/session-watch";
import { SubscriptionGate } from "@/features/subscription/ui/subscription-gate";
import { EmailBuilder } from "@/features/marketing/campaigns/email-builder/ui/email-builder";

export const metadata = { title: "Design email" };

type PageProps = { params: Promise<{ id: string }> };

// Full screen, outside the admin shell, like the website customiser.
export default async function DesignCampaignPage({ params }: PageProps) {
  const session = await getServerAuthSession();
  if (!session) redirect("/");

  const { id } = await params;
  return (
    <>
      <SessionWatch />
      <SubscriptionGate>
        <EmailBuilder campaignId={id} />
      </SubscriptionGate>
    </>
  );
}
