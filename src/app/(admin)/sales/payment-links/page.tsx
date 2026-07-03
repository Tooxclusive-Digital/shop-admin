import { FiLink } from "react-icons/fi";

export default function PaymentLinksPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
        <FiLink className="w-7 h-7 text-muted-foreground" />
      </div>
      <div className="space-y-1.5">
        <h1 className="text-xl font-semibold">Payment Links — Coming Soon</h1>
        <p className="text-sm text-muted-foreground max-w-sm">
          Create shareable links to collect payments via WhatsApp, Instagram, and more. This feature is on its way.
        </p>
      </div>
    </div>
  );
}
