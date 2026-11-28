import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="Analytics"
      phase={11}
      description="Compare businesses: AI resolution rate, handoff reasons, response times and costs."
      points={[
        "Per-business monthly reports for clients",
      ]}
    />
  );
}
