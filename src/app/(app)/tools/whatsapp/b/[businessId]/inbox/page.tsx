import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="Inbox"
      phase={3}
      description="Live conversations for this business: list, thread and customer panel."
      points={[
        "Take over from the AI, hand back, resolve",
        "Number filter when the business has several lines",
      ]}
    />
  );
}
