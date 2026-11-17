import { Suspense } from "react";
import { ChatsPage } from "@/features/inbox/ui/chats-page";

export const metadata = { title: "Chats" };

export default function Page() {
  // ChatsPage reads ?c= (useSearchParams), which needs a boundary.
  return (
    <Suspense>
      <ChatsPage />
    </Suspense>
  );
}
