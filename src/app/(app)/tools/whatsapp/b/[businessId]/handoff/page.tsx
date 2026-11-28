import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="Handoff Rules"
      phase={6}
      description="When the AI should bring in a person, and who gets alerted."
      points={[
        "Customer asks for a human, no answer, sensitive topics, frustration, VIPs",
        "Holding and after-hours messages, response-time limits",
      ]}
    />
  );
}
