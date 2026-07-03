import { EmptyState } from "@/shared/ui/empty-state";

export default function PaymentLinksPage() {
  return (
    <EmptyState
      illustration={{ src: "/illustrations/levitate.svg", alt: "" }}
      title="Payment Links — Coming Soon"
      description="Create shareable links to collect payments via WhatsApp, Instagram, and more. This feature is on its way — check back soon."
    />
  );
}
