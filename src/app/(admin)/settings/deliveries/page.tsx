import { redirect } from "next/navigation";

/**
 * How riders confirm a delivery moved to the Deliveries plugin's page,
 * beside each store's switch (2026-12-13). Old links land there.
 */
export default function DeliverySettingsMoved() {
  redirect("/plugins/deliveries#stores");
}
