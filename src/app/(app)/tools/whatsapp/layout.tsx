import type { ReactNode } from "react";

import { WhatsAppNavTabs } from "@/modules/whatsapp/components/WhatsAppNavTabs";

export default function WhatsAppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <WhatsAppNavTabs />
      <main className="flex-1 overflow-x-hidden">{children}</main>
    </div>
  );
}
