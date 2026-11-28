import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="Automations"
      phase={9}
      description="Rules that run before the AI: welcome menu, away message, keyword replies."
      points={[
        "Button and list menus",
        "Auto-tagging and routing",
      ]}
    />
  );
}
