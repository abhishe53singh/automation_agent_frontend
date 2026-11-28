import type { ReactNode } from "react";

import { AccountShell } from "@/modules/instagram/components/AccountShell";

export default function InstagramAccountLayout({ children }: { children: ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
