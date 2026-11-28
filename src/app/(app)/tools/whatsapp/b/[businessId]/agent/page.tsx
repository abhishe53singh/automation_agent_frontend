import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="AI Agent"
      phase={5}
      description="Configure how the AI answers customers for this business."
      points={[
        "Model, character and style profile, instructions, greeting",
        "Sandbox to test it as a customer",
      ]}
    />
  );
}
