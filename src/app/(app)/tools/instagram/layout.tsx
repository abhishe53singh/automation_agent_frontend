import type { ReactNode } from "react";

import { InstagramNavTabs } from "@/modules/instagram/components/InstagramNavTabs";

export default function InstagramLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <InstagramNavTabs />
      <main className="flex-1 overflow-x-hidden">{children}</main>
    </div>
  );
}
