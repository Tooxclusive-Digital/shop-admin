"use client";

import { useSearchParams } from "next/navigation";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsContent } from "@/shared/ui/tabs";

import ShippingOptionsClient from "./shipping/options/ui/shipping-options-client";
import {
  PICKUP_LIST_HREF,
  SHIPPING_HREF,
  type ShippingTab,
} from "./shipping-tabs";
import PickupLocationsClient from "./pickup/ui/pickup-locations-client";

export default function ShippingClient() {
  // In the address, so coming back from a pickup location lands on Pickup.
  const tab: ShippingTab =
    useSearchParams().get("tab") === "pickup" ? "pickup" : "options";
  const setTab = (next: ShippingTab) =>
    window.history.replaceState(
      null,
      "",
      next === "pickup" ? PICKUP_LIST_HREF : SHIPPING_HREF,
    );

  return (
    <>
      <div data-tour="shipping-tabs">
        <PageHeader title="Shipping" />
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as ShippingTab)}>
        <TabsContent value="options" className="mt-0">
          <ShippingOptionsClient tab={tab} onTabChange={setTab} />
        </TabsContent>
        <TabsContent value="pickup" className="mt-0">
          <PickupLocationsClient tab={tab} onTabChange={setTab} />
        </TabsContent>
      </Tabs>
    </>
  );
}
