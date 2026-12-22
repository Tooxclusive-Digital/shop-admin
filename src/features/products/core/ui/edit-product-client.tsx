"use client";

import { useSession } from "next-auth/react";
import { BackButton } from "@/shared/ui/back-button";
import { EditProduct } from "./edit-product";
import { ProductVariants } from "./product-variants";
import { useGetProduct } from "../hooks/use-product";
import { ViewLiveProductButton } from "./view-live-product-button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

const EditProductClient = ({ productId }: { productId: string }) => {
  const { data: session } = useSession();
  const { data: product } = useGetProduct(productId, session);
  const { activeStoreId } = useStoreScope();

  // A single product has no options to build, so the second tab would
  // only repeat its price and stock. Read from the saved product: a type
  // switched in the form takes effect, and brings the tab, once saved.
  // Shown once the product has loaded, so a single product never flashes
  // the tab bar while its type is still unknown.
  const showVariantsTab =
    !!product && (product as { productType?: string }).productType !== "simple";

  // key forces a full remount per product — without it React reuses the
  // same form/localImages state across navigations between products, which
  // is what caused productType (and anything else keyed off internal
  // state) to render stale or blank on a second visit instead of properly
  // re-hydrating.
  const editForm = <EditProduct key={productId} productId={productId} />;

  return (
    <>
      <BackButton href="/products?tab=products" label="Back to products" />
      <div className="mt-5">
        <PageHeader title={product?.name ?? "Edit product"}>
          <ViewLiveProductButton storeId={activeStoreId} product={product} />
        </PageHeader>
      </div>
      {!showVariantsTab ? (
        editForm
      ) : (
        <Tabs defaultValue="attributes" className="space-y-6 mt-0">
          <TabsList className="h-auto w-full justify-start rounded-none border-b p-0">
            <TabsTrigger value="attributes" className="-mb-px mr-7 px-0 pb-2.5">
              Details
            </TabsTrigger>
            <TabsTrigger
              value="variations"
              className="-mb-px mr-0 px-0 pb-2.5"
              data-tour="product-variations-tab"
            >
              Options and variants
            </TabsTrigger>
          </TabsList>

          <TabsContent value="attributes" className="space-y-6">
            {editForm}
          </TabsContent>

          <TabsContent value="variations" className="space-y-6">
            <ProductVariants key={productId} productId={productId} />
          </TabsContent>
        </Tabs>
      )}
    </>
  );
};

export default EditProductClient;
