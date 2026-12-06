import { redirect } from "next/navigation";

type PageProps = { params: Promise<{ id: string }> };

// The email is edited in the builder now.
export default async function EditCampaignPage({ params }: PageProps) {
  const { id } = await params;
  redirect(`/marketing/campaigns/${id}/design`);
}
