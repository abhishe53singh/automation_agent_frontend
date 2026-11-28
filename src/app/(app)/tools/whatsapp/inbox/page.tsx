import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="All Inboxes"
      phase={3}
      description="Every conversation across the businesses you can access, filterable by business and number."
      points={[
        "Live updates as messages arrive",
        "Filters: AI, waiting for human, mine, resolved",
      ]}
    />
  );
}
