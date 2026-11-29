import type { Metadata } from "next";

import { ModelSourceSetting } from "@/modules/llm/components/ModelSourceSetting";
import { SurfaceColorSettings } from "@/shared/components/SurfaceColorSettings";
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
        <CardContent className="space-y-5">
          <ThemeToggle />
          <div className="space-y-2">
            <div>
              <h3 className="text-sm font-medium text-foreground">Colors</h3>
              <p className="text-sm text-muted-foreground">
                Page background and card color for each theme. Pick a color or type a hex code;
                saved to your account. Unchanged colors use the defaults.
              </p>
            </div>
            <SurfaceColorSettings />
          </div>
        </CardContent>
      </Card>

      <ModelSourceSetting />
    </div>
  );
}
