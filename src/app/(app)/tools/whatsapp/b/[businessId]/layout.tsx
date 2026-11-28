import type { ReactNode } from "react";

import { BusinessWorkspaceShell } from "@/modules/whatsapp/components/BusinessWorkspaceShell";

export default function BusinessWorkspaceLayout({ children }: { children: ReactNode }) {
  return <BusinessWorkspaceShell>{children}</BusinessWorkspaceShell>;
}
