import { Suspense } from "react";
import { AssistantPage } from "@/features/assistant/ui/assistant-page";

export const metadata = { title: "AI Assistant" };

export default function Page() {
  // AssistantPage reads ?q= (useSearchParams), which needs a boundary.
  return (
    <Suspense>
      <AssistantPage />
    </Suspense>
  );
}
