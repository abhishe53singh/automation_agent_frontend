import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="Handoff Queue"
      phase={6}
      description="Chats where the AI handed over to a person, sorted by how long the customer has waited."
      points={[
        "Reason and AI summary for each handoff",
        "Claim, reply and hand back to the AI",
      ]}
    />
  );
}
