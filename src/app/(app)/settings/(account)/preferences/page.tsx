import type { Metadata } from "next";

import { ModelSourceSetting } from "@/modules/llm/components/ModelSourceSetting";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/Card";

export const metadata: Metadata = { title: "Preferences" };

/** Settings → Preferences: appearance and where models come from. */
export default function PreferencesPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Preferences</h2>
        <p className="text-sm text-muted-foreground">Appearance and the models your account uses.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>
            Light, dark or follow the system preference. Stored locally, applied instantly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeToggle />
        </CardContent>
      </Card>

      <ModelSourceSetting />
    </div>
  );
}
