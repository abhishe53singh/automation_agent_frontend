import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminGuard } from "@/modules/admin/components/AdminGuard";

export const metadata: Metadata = { title: "Admin" };

/** /admin/* — admins only; everyone else is redirected (see AdminGuard). */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminGuard>{children}</AdminGuard>;
}
