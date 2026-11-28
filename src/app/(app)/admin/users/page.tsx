import { AdminDashboard } from "@/modules/admin/components/AdminDashboard";

/** /admin/users — every user with their usage. */
export default function AdminUsersPage() {
  return <AdminDashboard initialTab="users" />;
}
