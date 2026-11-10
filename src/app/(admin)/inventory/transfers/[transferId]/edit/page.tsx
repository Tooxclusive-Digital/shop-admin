import { redirect } from "next/navigation";

type PageProps = { params: Promise<{ transferId: string }> };

// Items are edited on the transfer's own page now; old links land there.
export default async function Page({ params }: PageProps) {
  const { transferId } = await params;
  redirect(`/inventory/transfers/${transferId}`);
}
