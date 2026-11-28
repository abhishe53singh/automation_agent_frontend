import { redirect } from "next/navigation";

/**
 * /settings has no page of its own: Settings opens straight on the Profile tab.
 * Appearance and Model source live on the Preferences tab beside it.
 */
export default function SettingsPage() {
  redirect("/settings/profile");
}
