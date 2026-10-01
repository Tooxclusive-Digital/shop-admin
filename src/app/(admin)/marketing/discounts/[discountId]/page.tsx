"use client";

import { use } from "react";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetDiscountCodes } from "@/features/marketing/discounts/hooks/use-discounts";
import { DiscountForm } from "@/features/marketing/discounts/ui/discount-form";

const LIST_HREF = "/marketing/discounts";

type PageProps = { params: Promise<{ discountId: string }> };

const Page = ({ params }: PageProps) => {
  const { discountId } = use(params);
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const { data: discounts = [], isLoading } = useGetDiscountCodes(
    { storeId: activeStoreId },
    session,
    axios,
  );

  if (authStatus === "loading" || isLoading) return <Loading />;

  const discount = discounts.find((d) => d.id === discountId) ?? null;

  // A stale link, or one deleted in another tab. Said plainly rather than
  // rendering a blank form that would create a second code on submit.
  if (!activeStoreId || !discount) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Discount code not found"
        description="It may have been deleted, or you don't have a store selected."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to discounts" />
      <PageHeader
        title={discount.code}
        description="A code customers enter at checkout for money off."
        tooltip="Start and end dates are optional: leave them empty and the code has no time limit. Total uses caps redemptions across everyone; uses per customer limits each shopper."
      />

      <DiscountForm discount={discount} />
    </>
  );
};

export default Page;
