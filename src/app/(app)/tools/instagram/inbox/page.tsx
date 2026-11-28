import { Suspense } from "react";

import { InboxView } from "@/modules/instagram/components/InboxView";
import { Skeleton } from "@/shared/ui/Skeleton";

export default function InstagramInboxPage() {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-96 rounded-xl sm:m-6" />}>
      <InboxView />
    </Suspense>
  );
}
