import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="Templates"
      phase={10}
      description="Meta-approved message templates for follow-ups after the 24-hour window."
      points={[
        "Builder with phone preview",
        "Approval status sync",
      ]}
    />
  );
}
